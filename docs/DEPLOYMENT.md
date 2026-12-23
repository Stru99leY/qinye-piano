# 琴页部署与回退

[正式站](https://qinye-piano.vercel.app) · [Actions](https://github.com/Stru99leY/qinye-piano/actions) · [Vercel 项目](https://vercel.com/stru99leys-projects/qinye-piano)

## 验证和交付

1. 推送开发分支或向 main 提交 PR 后，GitHub Actions 在 Windows 上安装锁定版本，重建十首曲谱，运行 Edge、配对、练习、PDF 及网页访问控制测试。失败时打开对应运行记录查看失败步骤。
2. main 通过检查后，publish 作业只取回本次经过测试的网页产物。它只将 `api/index.js` 和 `vercel.json` 写入 production 分支，提交信息记录来源 SHA。普通分支和 PR 无发布写权限。源码根目录的 vercel.json 禁用了源码分支自动部署。
3. Vercel 的 GitHub App 需获准访问此仓库，并把项目的 Production Branch 设为 production。配置后由 Vercel 监听该分支。首发可用 CLI 在本机部署同一目录。Actions 绿色仅意味着代码已交付到 GitHub，应在 Vercel 的 Deployments 检查实际部署和域名。
4. 正式站验证应覆盖未登录首页和 API 返回 401，正确登录后可打开《In Love》，`/reader.html` 和 `/sources/In_Love.pdf` 返回 404。发布后练习位置仍由各浏览器独立保存。

## 首次关联

部署自己的副本时，请替换下方仓库和项目名称。先使用 GitHub 账号给 Vercel 应用授予相应仓库的权限，再用已登录的 Vercel CLI 关联。仅在项目尚未关联时运行第一条命令。

~~~powershell
vercel git connect https://github.com/Stru99leY/qinye-piano.git --project qinye-piano --yes
vercel project update qinye-piano --git-branch production
~~~

在 Vercel 的 Production 环境中将 `QINYE_PASSWORD` 设为敏感变量，用户名固定为 `piano`。未配置密码时服务返回 503。请勿在代码、提交记录、构建日志、网址或截图中保存密码。变更后重新部署。

## 手动发布与恢复

~~~powershell
python -X utf8 project.py release
if ($LASTEXITCODE -eq 0) { vercel deploy deploy-output --project qinye-piano --prod --yes }
~~~

只部署生成的 deploy-output 目录。检查线上内容时使用正式域名。Vercel 登录密码和局域网八位配对码分别生效。线上不会提供原始 PDF 或备份文件下载。浏览器可能记住登录凭据，公共设备请使用隐私窗口并在用完后关闭。

如新版发生故障，先在 Vercel 的 Deployments 中回到上一份已验证的受保护部署，并检查登录仍生效。再在 main 回退有问题的提交，通过 CI 重新发布。旧版本不应覆盖个人记录，升级和回退前请另行导出 JSON。

## 可选的个人云端副本

在独立的 Supabase 项目运行 [001_personal_library.sql](../supabase/migrations/001_personal_library.sql)，启用邮箱密码登录，并把 Auth 的 Site URL 设为自己的站点地址。将项目 URL 和可发布密钥分别写入 Vercel Production 的 `QINYE_SUPABASE_URL` 和 `QINYE_SUPABASE_PUBLIC_KEY`。只能用 sb_publishable_ 开头的密钥。不要给前端或部署包配置管理密钥。未配置时仍可离线传单曲。

阅谱密码校验通过后，/api/index?cloud=1 返回这两个客户端配置。用户浏览器直接登录 Supabase，登录令牌只在内存中。数据库按 owner_id 隔离，原件存在私有桶中用户 ID 对应的文件夹。项目管理员需按实际需要配置注册、邮件发送、存储和用量限制。正式运行前请用两个独立测试账号验证隔离和取回。CI 用模拟接口测试传谱，不向外发送邮件。

/api/index?midi=编号 只允许读取 sources/discovery.json 中列明的 Mutopia MIDI 路径。外部直链始终由浏览器直接访问。
