import test from 'node:test';
import assert from 'node:assert/strict';
import { extractWechat, articleMarkdown } from './import-wechat.mjs';

const source = 'https://mp.weixin.qq.com/s/example';
const stamp = Date.parse('2024-02-29T00:30:00+08:00') / 1000;
const page = (script = `var ct = '${stamp}';`, date = '') => `<h1 class="rich_media_title">Test title</h1><em id="publish_time">${date}</em><script>${script}</script><div id="js_content"><p>Paragraph <a href="javascript:alert(1)">link</a></p><img data-src="https://mmbiz.qpic.cn/example.jpg" onerror="alert(1)"><pre><code>let x = 1;</code></pre><table><tr><td>cell</td></tr></table><script>alert(1)</script></div>`;

test('timestamp uses Beijing calendar date, preserves content and cleans scripts', () => {
  const result = extractWechat(page(), source);
  assert.equal(result.date, '2024-02-29');
  assert.equal(result.images, 1);
  assert.match(result.body, /<pre><code>let x = 1;/);
  assert.match(result.body, /<table>/);
  assert.match(result.body, /src="https:\/\/mmbiz.qpic.cn/);
  assert.doesNotMatch(result.body, /script|onerror|javascript:/);
  assert.match(articleMarkdown(result), /date: 2024-02-29/);
});

test('never executes script expressions', () => {
  assert.throws(() => extractWechat(page('var ct = (() => { throw new Error("EXECUTED"); })();'), source), /未找到/);
});

test('valid visible date is accepted without scripts', () => {
  assert.equal(extractWechat(page('', '2024年2月29日 00:30'), source).date, '2024-02-29');
});

test('missing, invalid, and conflicting dates fail closed', () => {
  assert.throws(() => extractWechat(page(''), source), /未找到/);
  assert.throws(() => extractWechat(page('var ct = "invalid";'), source), /无效/);
  assert.throws(() => extractWechat(page('', '2024-02-30'), source), /无效/);
  assert.throws(() => extractWechat(page(undefined, '2024-03-01'), source), /冲突/);
});

test('rejects verification pages and lookalike source domains', () => {
  assert.throws(() => extractWechat('<h2>环境异常</h2>', source), /正文/);
  assert.throws(() => extractWechat(page(), 'https://mp.weixin.qq.com.evil.test/s/example'), /来源/);
});
