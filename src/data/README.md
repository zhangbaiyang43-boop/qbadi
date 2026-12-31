# src/data 数据文件说明

三个内容数据源 + 一个 auto 生成产物。**所有数据均人工/程序编纂，禁止编造热度数据。**

## 1. index.mjs — 主词库
- `CATS`：8 个分类（fresh/ancient/cute/cool/funny/chuuni/en/single），共 644 个网名，每类含 `sig` 2 个招牌名（必须是 words 成员，写入脚本断言）。
- `CHAR_MEANINGS`（default export）：单字意象字典 **711 字**，覆盖全部中文词库用字；每字 8-12 字意象短句，句式刻意差异化。
- 覆盖边界：中文首字已全量覆盖（`scripts/check-meanings-coverage.mjs` prebuild 门禁断言）；英文词库用 `etymologies.mjs` 兜底。
- 维护规则：加新词库/新名字 → 必须给新用字补字典条目，否则 prebuild exit 1；每字短句不得与已有条目句式雷同。

## 2. etymologies.mjs — 英文名词源库
- 覆盖 en 词库**全量 80 词**（门禁断言 80/80），每词一句真实语源/文化意象（拉丁/希腊/日语/植物/星象等），**零编造**。
- 维护规则：en 词库加词必须同步补词源；语源不确定时宁可写意象来源（"日语'雪'"）也不写错误语源。

## 3. kw.mjs — kw 长尾矩阵核心
- `PLATFORMS`（9 平台，含 catIds 指向 CATS 分类）、`ADJS`、`KW_PAGES`（手动条目）+ 模块加载时合并 `kwAuto.json`。
- `POOLS`：18 段分族文案（game/social/common 各 6），句子级槽位 `[[a|b|c]]` 按 slug+槽序哈希确定性选取。
- 含义速览：每页取前 2 个名字 → 中文名取首字+字典命中次字（双字收尾句按 `FAMILY` 三族分流，单字名走"单字点题"三版）；英文名查词源池取前 2 个命中。
- 维护规则：改 POOLS/收尾句必须跑 `node --input-type=module` 对拍同 slug 跨构建一致；`FAMILY[...]` 的 key 是**平台 slug**（不是 PLATFORMS 对象）。

## 4. kwAuto.json — auto 页产物
- 由 `scripts/gen-kw-daily.mjs`（每日 02:30 cron，游标存 `reports/kw-auto-state.json`）生成，**勿手改**；拼音语义 slug 冲突加 `-2`。

## 门禁
- `prebuild` = `check-chars.mjs`（缺字）+ `check-meanings-coverage.mjs`（字典/词源覆盖率），任一失败阻断构建。
