# NEON ANCHOR Netlify Git 部署

这个目录是完整的 Next.js 服务端部署版，不是 Netlify Drop 静态版。DeepSeek、访问密码、PWA 和本地 IndexedDB 功能都会保留。

## 1. 上传到 Git

把整个目录上传到一个新的 GitHub 仓库。不要上传 `.env.local`、`node_modules`、`.next` 或 `.next-build`；它们已经在 `.gitignore` 中排除。

## 2. 在 Netlify 创建站点

1. 选择 **Add new site → Import an existing project**。
2. 连接刚才的 GitHub 仓库。
3. Netlify 会读取 `netlify.toml`，构建命令为 `npm run build:netlify`，发布目录为 `.next`。
4. 点击部署。

不要使用 Netlify Drop。Drop 只适合静态文件，无法运行本项目的 `/api/ai/*` 服务端接口。

## 3. 配置环境变量

在 Netlify 的 **Site configuration → Environment variables** 中添加：

```text
DEEPSEEK_API_KEY=你的DeepSeek API Key
SESSION_SECRET=至少32位的随机字符串
APP_PASSWORD=你的站点访问密码
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_DEFAULT_MODEL=deepseek-chat
DEEPSEEK_PRO_MODEL=deepseek-reasoner
```

`DEEPSEEK_API_KEY` 和 `APP_PASSWORD` 可以暂时留空。公网使用时强烈建议设置 `APP_PASSWORD`，避免其他人消耗你的 DeepSeek 额度。每次修改环境变量后需要重新部署。

如果不在 Netlify 设置 `DEEPSEEK_API_KEY`，也可以在应用的“设置 → AI设置”中输入 Key。此时 Key 会使用 `SESSION_SECRET` 加密，并保存在当前浏览器的 HttpOnly Cookie 中；不会进入 localStorage、IndexedDB 或 Git 仓库。

## 4. 验证

部署成功后依次检查：

1. 首页和设置页可以正常打开。
2. 设置页显示“API配置状态：已连接”。
3. 保存一条本地训练记录。
4. 执行一次 AI 分析。
5. 手机浏览器中添加到主屏幕，确认 PWA 可以启动。

训练记录仍只保存在当前浏览器的 IndexedDB 中。更换浏览器或设备不会自动同步，请定期导出 JSON 备份。
