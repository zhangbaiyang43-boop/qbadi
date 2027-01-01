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

---

# 人工扩容速查卡（cron 之外动手时照这里做）

> 现状：`prebuild` 挂了**两道门禁**——`check-chars.mjs`（缺字阻断）+ `check-meanings-coverage.mjs`（字典/词源覆盖率阻断）。任何扩容不达标，构建直接 exit 1。**改完必跑 `npm run build`，全绿才算完。**

## A. 加词库（给某个分类加名字）

1. 改 `src/data/index.mjs`：在对应 CATS 分类的 `words` 数组里加名字（≤7 字；加完同步更新 `sig` 招牌名断言要求——sig 必须仍在 words 里）。
2. **新名字的每个用字必须已在 `src/data/charMeanings.mjs` 字典里**——不在就给缺的字补一条（8-12 字意象短句，句式不得与已有条目雷同）。运行 `node scripts/check-chars.mjs` 可列出所有缺字。
3. 若该名字进 en（英文）词库：必须在 `src/data/etymologies.mjs` 补词源（真实语源；不确定就写意象来源，**不许编造语源**）。
4. 验证：`npm run build`（prebuild 两道门禁自动跑）→ 全绿 → 页面数增加量符合预期。

## B. 补字典（加中文字释义）

1. 改 `src/data/charMeanings.mjs`：`'字':'8-12字意象短句'`，句式差异化（现状 711 字，全站中文词库用字已全覆盖，此步只为新用字服务）。
2. 无需改页面：`kw.mjs` 的 `DICT_COUNTS.chars` 构建期自动取实数，页面上的"711 字"自动跟随。
3. 验证：`node scripts/check-meanings-coverage.mjs` + `npm run build`。

## C. 补词源（加英文名）

1. 改 `src/data/etymologies.mjs`：`'Word': '语源/意象一句'`；en 词库当前 80 词全覆盖（门禁断言 80/80，加词不加词源会 **prebuild exit 1**）。
2. 页面上"80 词"经 `DICT_COUNTS.etym` 自动跟随，无需改模板。

## D. 加 kw 专题（手动长尾页）

1. 改 `src/data/kw.mjs` 的 `KW_PAGES`：`{slug:'kw-YYYYMMDD-平台-形容词(-类型)', platform, adj, type, date:'2027年X月X日', iso:'YYYY-MM-DD', festival?, weekly?, n?}`。
2. slug 规则：手动页 `kw-YYYYMMDD-platform-adj(-type)`；**不得手改** `src/data/kwAuto.json`（cron 02:30 自动生成，游标在 `reports/kw-auto-state.json`）。
3. 改 POOLS 文案/收尾句后必做**确定性对拍**：同 slug 两次构建 `meanings`/`extra` 必须 JSON 相等（无 Math.random，全哈希）。
4. 注意 `FAMILY[...]` 的 key 是**平台 slug**（如 `'wangzhe'`），不是 PLATFORMS 对象——传错会静默走通用版。

## E. 构建与发布

```bash
npm run build    # 门禁 + 产出 dist/（kw 详情自动带上槽位段落+含义速览+出处小字）
node scripts/ad-audit.mjs   # 广告密度红线 30%
```

推送按 `reports/git-sync-rules.md` 执行（先 fetch+rebase，git 身份已全局配置）；页面数字（字典/词源/词库总量）全部构建期实数注入，**永远不要在模板里手写数据规模**。

