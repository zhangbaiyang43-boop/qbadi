# 上线检查清单（按顺序执行，全部打勾才算上线完成）

## 一、上线前（本地）
- [ ] `astro.config.mjs` 的 `site` 改成真实域名（影响 canonical / sitemap / og:url / JSON-LD）
- [ ] `deploy/nginx-qumingba.conf` 的 `server_name` 改成真实域名
- [ ] `npm run build` → 全站死链扫描 0 → 提交 git

## 二、服务器
- [ ] nginx 配置落位：`cp deploy/nginx-qumingba.conf /etc/nginx/sites-available/ && ln -s ../sites-available/qumingba.conf /etc/nginx/sites-enabled/`
- [ ] `nginx -t` 语法检查 → `systemctl reload nginx`
- [ ] HTTPS：`certbot --nginx -d 域名 -d www.域名`（自动改写 443 + 跳转）

## 三、站长平台（收录启动）
- [ ] 百度搜索资源平台：添加站点 → 验证 → 提交 `https://域名/sitemap-index.xml`
- [ ] Google Search Console：添加资源 → 提交同一 sitemap
- [ ] 主动推送首批 URL：把首页 + 8 分类页 + 47 专题页手动提一遍

## 四、广告
- [ ] AdSense 账号申请/过审（需有一定流量，可先上站）
- [ ] 3 个广告位替换：首页 2 个 `.ad` div + 详情/分类/专题页的 `.ad-inline`，`Base.astro` 中统一加 AdSense script
- [ ] 广告脚本加 `loading="lazy"` / `async`，避免影响 LCP

## 五、GitHub Actions（自动每日更新）
- [ ] 仓库 Secrets 配置 4 个：`DEPLOY_HOST` / `DEPLOY_USER` / `DEPLOY_KEY`（私钥全文）/ `DEPLOY_PATH`
- [ ] 手动触发一次 workflow（workflow_dispatch），确认五步全绿
- [ ] 次日 0 点后检查：`/daily/新日期/` 已自动生成并部署

## 六、上线后自检（deploy.sh 已含本地部分，线上再跑一遍）
- [ ] `curl -s -o /dev/null -w '%{http_code}' https://域名/` → 200
- [ ] 抽检 10 个 URL（首页/分类/专题/中文详情页/daily）全 200
- [ ] `https://域名/sitemap-index.xml` 与 `robots.txt` 可访问
- [ ] 手机打开首页：布局、复制按钮、广告占位正常
