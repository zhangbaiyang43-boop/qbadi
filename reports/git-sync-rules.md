# git 同步流程（防 cron 撞车）

本仓库 `/workspace/qbadi-repo` 是 git 部署副本；主副本 `/workspace/qumingba` 非仓库，改动先 cp 同步过来再提交。

## 铁律

1. **每次推送前必先 fetch + rebase 远端**——02:30 扩量 cron 会自动提交（"kw daily batch"），任何手动推送都可能撞 non-fast-forward。
   ```
   cd /workspace/qbadi-repo
   git -c user.name=zhangbaiyang43-boop -c user.email=zhangbaiyang43-boop@users.noreply.github.com fetch https://github.com/zhangbaiyang43-boop/qbadi.git main
   git -c user.name=... rebase FETCH_HEAD
   git push https://TOKEN@github.com/zhangbaiyang43-boop/qbadi.git main:main
   ```
2. **身份配置不持久**——sandbox git 身份未全局配置，`-c user.name/-c user.email` 只对单条命令生效；pull/rebase/commit/merge 每条都要带，否则会掉进 detached rebase 卡死（已在 2027-01-01 踩过）。一次性修复：
   `git config --global user.name zhangbaiyang43-boop && git config --global user.email zhangbaiyang43-boop@users.noreply.github.com`（若环境重置则重跑）。
3. **push 失败勿盲重试**——先 `git fetch` + `git log HEAD..FETCH_HEAD` 判断谁 ahead；看到 "cannot pull with rebase: uncommitted changes" 先 add/commit 再 rebase。
4. **卡在 detached rebase 时**：`git rebase --abort` → `git checkout main` → 带身份 rebase FETCH_HEAD → 再推。
5. 推送后 CF 构建 ~2 分钟，验证一律 sleep 150+ 后抓 https://qbadi.com。
