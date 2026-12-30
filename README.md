# 取名吧（qumingba）— Astro 静态站

面向搜索引擎的网名站：Astro 全静态输出，290 个页面构建仅需 ~2 秒。

## 常用命令

```bash
npm run dev        # 本地开发 http://localhost:4321
npm run build      # 产出 dist/ 静态文件
npm run preview    # 本地预览 dist
```

## 目录结构

- `src/data/index.mjs` — **唯一数据源**：分类词库 + 长尾组合生成器。加新词/新限定词只改这里，重建后全站生效。
- `src/layouts/Base.astro` — 全站 SEO/GEO 头部模板（title/desc/canonical/OG/JSON-LD）。
- `src/pages/` — index（首页）、cats/[id]（分类页）、topic/[slug]（专题页）、name/[slug]（名字详情页）、rss.xml。
- `public/robots.txt`

## 页面数量与增量

页面 = 1 首页 + 1 分类索引 + 8 分类页 + 风格×限定词专题页（~44）+ 名字详情页（240）+ 2 索引页。
**加 30 个新词 → 自动 +30 个详情页**；加一个限定词（如"抖音爆款"）→ 自动 +8 个专题页。

## 上线步骤（等域名就绪后）

1. 把 `astro.config.mjs` 的 `site` 换成真实域名。
2. 部署 dist/ 到任意静态托管（nginx / Cloudflare Pages / 宝塔静态站均可）。
   - nginx 需开 `try_files` + 开启 gzip/brotli；目录 `location / { try_files $uri $uri/ =404; }`。
3. 到百度搜索资源平台 + Google Search Console 提交 `sitemap-index.xml`。
4. 广告位：替换 3 个 `.ad` 占位 div 为 AdSense 代码（页面内已标注位置）。

## Agent 自动更新（后期接入）

- 词库落成 `src/data/words.json` 后，agent 只需在满足前置条件时写入新词并触发 `npm run build` + 部署。
- CI 方案：`.github/workflows/daily.yml` 每天 UTC 16:00（北京时间 0 点）自动跑
  `check-chars → build → daily.mjs`，回推 `public/history/dates.json` 与 `daily-data/`，然后 rsync 到服务器（或切 Cloudflare Pages）。所需 Secrets：`DEPLOY_HOST / DEPLOY_USER / DEPLOY_KEY / DEPLOY_PATH`。
- **daily 历史页机制**：日期页 = 最近 90 天 ∪ `public/history/dates.json` 登记的历史日期（由 daily.mjs 每日追加）。已上线的日期页永不再生成时消失 → 不产生 404。
- 服务器方案：crontab `0 0 * * * cd /workspace/qumingba && node scripts/check-chars.mjs && npm run build && node scripts/daily.mjs && rsync ...`

