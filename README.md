# Hanson Zhang 的技术花园

使用 Astro 构建的个人品牌站，展示独立应用、开源项目与开发手记。

## 本地开发

```bash
npm install
npm run dev
```

## 构建

```bash
npm run build
```

## GitHub Pages 部署

Astro 可以通过 GitHub Pages 部署。当前仓库使用 `.github/workflows/deploy.yml` 在推送到 `main` 或 `master` 后执行：

1. 安装依赖：`npm install`
2. 构建静态站点：`npm run build`
3. 上传 `dist/` 到 GitHub Pages

仓库设置里需要把 **Settings → Pages → Source** 设为 **GitHub Actions**。当前仓库使用自定义域名，所以 `CNAME` 放在 `public/CNAME`，构建时会被 Astro 复制进最终产物。

## 内容结构

### 导入微信公众号文章

从自行保存的完整文章 HTML 提取正文和原始发布日期，不读取浏览器登录态，也不执行网页脚本：

```bash
node scripts/import-wechat.mjs --html /absolute/path/article.html --slug article-name --source 'https://mp.weixin.qq.com/s/example' --topic 'Swift / iOS'
```

默认仅预览标题、日期证据、图片数量和目标路径，确认后追加 `--write` 写入文章。日期按北京时间（`Asia/Shanghai`）处理；缺失、无效或互相冲突时停止，不使用导入当天日期。已有文件不覆盖，同标题或同来源链接会提示疑似重复。

正文以清洗过的 HTML 保存在 Markdown 中，保留代码块和表格；图片仅保留原地址，未自动下载，微信防盗链可能导致图片无法显示。此脚本不生成封面，导入后需补充同名封面并检查图片和排版。脚本不请求微信或第三方接口，不处理验证码或访问限制。

验证：`node --test scripts/import-wechat.test.mjs`。

### 目录与封面

首页展示个人海报、独立作品和精选文章。作品集位于 `/apps/`，早期项目位于 `/projects/`，文章、分类及时间归档分别位于 `/blog/`、`/topics/` 和 `/archives/`。每篇文章使用独立的概念插画封面，位于 `public/images/covers/<文章文件名>.webp`。新增文章时需添加同名封面，建议尺寸 1200 × 500，单张不超过 100 KB。

- `src/content/blog`：技术文章（原笔记栏目已合并，旧笔记链接会跳转到对应文章）
- `src/content/projects`：项目与产品
- `src/content/topics`：文章分类

第一版先迁移少量代表内容，用于验证视觉风格、内容模型和 Astro 构建流程。
