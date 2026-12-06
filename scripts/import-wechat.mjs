import { readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { load } from 'cheerio';
import { parse } from 'acorn';
import sanitizeHtml from 'sanitize-html';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dateFields = new Set(['ct', 'create_time']);
const fields = new Set([...dateFields, 'msg_title', 'msg_desc', 'msg_link', 'msg_cdn_url']);

// Read only literal assignments from the syntax tree. Never execute page scripts.
function scriptFields($) {
  const found = new Map();
  function record(name, value) {
    if (!fields.has(name) || value?.type !== 'Literal' || !['string', 'number'].includes(typeof value.value)) return;
    found.set(name, [...(found.get(name) ?? []), value.value]);
  }
  function walk(node) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier') record(node.id.name, node.init);
    if (node.type === 'AssignmentExpression' && node.operator === '=' && node.left.type === 'MemberExpression') {
      const left = node.left;
      if (left.object.type === 'Identifier' && ['window', 'd'].includes(left.object.name)) {
        record(left.computed ? left.property.value : left.property.name, node.right);
      }
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === 'object') walk(value);
    }
  }
  $('script:not([src])').each((_, element) => {
    try { walk(parse($(element).html() ?? '', { ecmaVersion: 'latest', sourceType: 'script' })); }
    catch { /* Invalid/non-JavaScript blocks are not trusted as metadata. */ }
  });
  return found;
}

function beijingDate(value) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(value);
  const get = type => parts.find(part => part.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function visibleDate(text) {
  const match = text.trim().match(/^(\d{4})[-/年](\d{1,2})[-/月](\d{1,2})(?:日)?(?:\s|$)/);
  if (!match) throw new Error('页面发布日期无法识别，必须保留完整年月日。');
  const [, y, m, d] = match;
  const iso = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  const date = new Date(`${iso}T00:00:00+08:00`);
  if (!Number.isFinite(date.getTime()) || beijingDate(date) !== iso) throw new Error('页面发布日期无效。');
  return iso;
}

function sourceUrl(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.hostname !== 'mp.weixin.qq.com' || url.username || url.password || url.port || !/^\/s(?:\/|$)/.test(url.pathname)) {
    throw new Error('来源必须是 https://mp.weixin.qq.com/s/… 文章链接。');
  }
  url.hash = '';
  for (const key of [...url.searchParams.keys()]) {
    if (!['__biz', 'mid', 'idx', 'sn'].includes(key)) url.searchParams.delete(key);
  }
  return url.href;
}

export function extractWechat(html, source) {
  const $ = load(html);
  const content = $('#js_content');
  if (content.length !== 1) throw new Error('缺少唯一的 #js_content 正文；可能是验证页或不完整的 HTML。');
  const meta = scriptFields($);
  const decode = value => load(`<body>${sanitizeHtml(String(value), { allowedTags: [], allowedAttributes: {} })}</body>`)('body').text();
  const first = field => meta.get(field)?.[0];
  const title = ($('.rich_media_title').first().text() || $('meta[property="og:title"]').attr('content') || decode(first('msg_title') ?? '')).trim();
  if (!title) throw new Error('缺少文章标题。');

  const evidence = [];
  for (const field of dateFields) {
    for (const value of meta.get(field) ?? []) {
      const seconds = Number(value);
      const date = new Date(seconds * 1000);
      if (!Number.isInteger(seconds) || seconds <= 0 || !Number.isFinite(date.getTime())) throw new Error(`${field} 发布时间戳无效。`);
      evidence.push({ field, raw: value, date: beijingDate(date) });
    }
  }
  for (const id of ['publish_time', 'post-date']) {
    const text = $(`#${id}`).text().trim();
    if (text) evidence.push({ field: id, raw: text, date: visibleDate(text) });
  }
  if (!evidence.length) throw new Error('未找到可验证的原始发布日期，不会使用当前日期代替。');
  const dates = new Set(evidence.map(item => item.date));
  if (dates.size !== 1) throw new Error(`发布日期冲突：${JSON.stringify(evidence)}`);
  const original = sourceUrl(source || $('meta[property="og:url"]').attr('content') || first('msg_link') || '');

  content.find('img').each((_, element) => {
    const image = $(element);
    const src = image.attr('data-src') || image.attr('src');
    if (src) {
      try { image.attr('src', new URL(src, original).href); } catch { image.removeAttr('src'); }
    }
  });
  const body = sanitizeHtml(content.html(), {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img'],
    allowedAttributes: { a: ['href', 'title'], img: ['src', 'alt', 'width', 'height'], code: ['class'], th: ['colspan', 'rowspan'], td: ['colspan', 'rowspan'] },
    allowedSchemes: ['https', 'http'],
    allowProtocolRelative: false,
    nonTextTags: ['script', 'style', 'textarea', 'option', 'noscript'],
  }).trim();
  const text = load(body).text().replace(/\s+/g, ' ').trim();
  if (!text) throw new Error('清洗后正文为空，不导入。');
  const description = ($('meta[name="description"]').attr('content') || $('meta[property="og:description"]').attr('content') || text).trim().slice(0, 180);
  return { title, description, date: evidence[0].date, source: original, body, evidence, images: load(body)('img').length };
}

export function articleMarkdown(article, topics = []) {
  return `---\ntitle: ${JSON.stringify(article.title)}\ndescription: ${JSON.stringify(article.description)}\ndate: ${article.date}\ntopics: ${JSON.stringify(topics)}\ntags: []\nfeatured: false\n---\n\n${article.body}\n\n原文：[微信公众号](${article.source})\n`;
}

async function main() {
  const { values } = parseArgs({ options: {
    html: { type: 'string' }, source: { type: 'string' }, slug: { type: 'string' },
    topic: { type: 'string', multiple: true }, write: { type: 'boolean', default: false },
  } });
  if (!values.html || !values.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.slug)) {
    throw new Error('用法：node scripts/import-wechat.mjs --html article.html --slug article-name [--source 原文链接] [--topic 分类] [--write]');
  }
  const html = await readFile(resolve(values.html), 'utf8');
  if (Buffer.byteLength(html) > 10 * 1024 * 1024) throw new Error('HTML 超过 10 MB，请先检查文件。');
  const article = extractWechat(html, values.source);
  const directory = resolve(root, 'src/content/blog');
  for (const name of await readdir(directory)) {
    if (!/\.mdx?$/.test(name)) continue;
    const existing = await readFile(resolve(directory, name), 'utf8');
    if (existing.includes(article.source) || existing.includes(`title: ${JSON.stringify(article.title)}`)) {
      throw new Error(`疑似重复文章：${name}，请人工核对。`);
    }
  }
  const target = resolve(directory, `${values.slug}.md`);
  console.log(JSON.stringify({ title: article.title, date: article.date, dateEvidence: article.evidence, images: article.images, target, write: values.write }, null, 2));
  if (values.write) await writeFile(target, articleMarkdown(article, values.topic), { flag: 'wx' });
  else console.log('仅预览；确认信息后加 --write 写入。图片保留原链接，尚未本地化。');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
