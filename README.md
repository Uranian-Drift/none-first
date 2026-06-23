# NEON ANCHOR

情绪自主与关系训练系统（Emotional Autonomy Training System）。这是一个单用户、本地优先、手机优先、可离线安装的 60 天行为训练 PWA。默认启用原创游戏化模式 **NEON BOND：夜航关系学院**，也可以随时切回简洁训练模式。

## NEON BOND 世界观与边界

夜航关系学院位于原创未来城市“夜航城”。用户作为夜航学员，通过现实中的独处、行动、情绪、表达和健康连接训练修复“关系核心”。学院训练的是进入、维持、识别和退出稳定亲密关系的能力，不把伴侣或心动对象作为奖励。

项目不使用哈利·波特、霍格沃茨或其他受保护 IP 的名称、角色、服装、音乐和视觉元素。人物原型不按颜值、身材、财富或稀有度分级，不提供追求成功率、脱单预测或“完成训练即可获得某个人”的承诺。

## 功能列表

- 60 天静态训练课程，第 1-30 天偏情绪自主，第 31-60 天偏关系连接、表达与边界。
- 首次使用三步引导，默认按完成次数推进训练日，断签不清零。
- 今日页支持训练卡、倒计时、快速打卡、详细记录、草稿自动保存和正式保存。
- IndexedDB 本地存储：settings、dailyRecords、aiReports、drafts、coachMessages、appMeta。
- 历史页支持列表/日历、筛选、搜索、编辑、删除确认、8 秒撤销。
- 趋势页基于真实记录生成图表与周期统计，记录少于 3 条时不判断趋势。
- DeepSeek AI 通过服务端代理调用，支持平台环境变量或当前浏览器的加密 HttpOnly Cookie，Key 不进入本地训练数据库。
- AI 分析前隐私预览，支持脱敏和自由文本发送开关。
- Markdown 阅读导出、JSON 结构化备份与恢复。
- PWA manifest、service worker、离线页面和本地应用壳缓存。
- 可选 APP_PASSWORD 单用户访问保护。
- 八章原创主线、每章现实 Boss 任务、30 个每日情境事件、15 个永久成就和 8 个行为工具。
- 五大核心、稳定亲密关系准备度、六级训练称号和四种纯展示资源。
- 8 种关系原型、男性/女性共 16 份角色配置，以及最多 3 个原型的非百分比适配探索。
- 默认关闭的“心动对象现实校准舱”，只整理事实、投射、互惠、不匹配、可控行动和停止条件。

## 技术栈

Next.js App Router、React、TypeScript strict、Tailwind CSS、IndexedDB、Dexie、dexie-react-hooks、Zod、date-fns、Recharts、Lucide React、Vitest、Testing Library、Playwright。

## 本地运行

```bash
npm install
npm run dev
```

打开 `http://localhost:3000`。

## 环境变量

复制 `.env.example` 为 `.env.local`，按需填写；也可以在应用的“设置 → AI设置”里输入 DeepSeek API Key，Key 会使用 `SESSION_SECRET` 加密后保存在当前浏览器的 HttpOnly Cookie 中：

```bash
DEEPSEEK_API_KEY=
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_DEFAULT_MODEL=deepseek-chat
DEEPSEEK_PRO_MODEL=deepseek-reasoner
APP_PASSWORD=
SESSION_SECRET=
```

DeepSeek API Key 只保存在服务端环境变量、服务端 `.env.local`，或加密的 HttpOnly Cookie 中。不要把 Key 写进前端代码、localStorage、IndexedDB 或 Git 仓库。

## 开发命令

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run e2e
```

## 部署

Netlify Git 部署请直接连接代码仓库，项目会读取 `netlify.toml` 并执行 `npm run build:netlify`。不要使用 Netlify Drop，它无法运行 `/api/ai/*` 服务端接口。完整步骤见 [`NETLIFY_DEPLOY.md`](./NETLIFY_DEPLOY.md)。

生产环境建议设置 `DEEPSEEK_API_KEY`、`SESSION_SECRET`，公网部署时设置 `APP_PASSWORD`，避免他人消耗 API。若使用设置页输入 Key，生产环境必须先配置 `SESSION_SECRET`。

## PWA 安装

用手机浏览器打开站点后，通过浏览器菜单选择“添加到主屏幕”。离线时可继续填写、保存、查看历史和导出；AI 分析需要网络。

## 游戏化数据与迁移

数据库名称仍为 `neon_anchor_db`。原表 `settings`、`dailyRecords`、`aiReports`、`drafts`、`coachMessages`、`appMeta` 保留，新增：

`gameProfile`、`gameProgress`、`rewardEvents`、`achievements`、`userAchievements`、`randomEventHistory`、`bossAttempts`、`toolsUsage`、`storyProgress`、`archetypeProgress`、`relationshipCalibrations`。

旧用户首次打开新版时会先把旧设置、记录、AI 报告和草稿写入 `appMeta.gamificationMigrationSnapshot`，再按旧记录重算五核、章节、等级和历史奖励。迁移标记为 `gamificationMigrationVersion`，所有奖励使用 `sourceType + sourceId + rewardType` 唯一来源键；迁移或刷新可安全重试，同一旧记录只结算一次。升级不会修改原始 `dailyRecords`。

## 五大核心与准备度

- 独处核心：完成暴露、实际分钟、强度前后变化、首次逃离冲动和身体觉察。
- 行动核心：独立行动、行动时长和行为稳定自评。
- 情绪核心：情绪/身体命名、冲动延迟、冲动前后变化和情绪稳定自评。
- 表达核心：感受、需要、旧模式、成熟表达、清楚请求和真实边界。
- 关系核心：健康连接目的、回应依赖、反复查看、焦虑追发与边界保持。

每项核心主要使用最近 30 条正式记录。缺失字段不按 0 分处理，没有证据时显示“记录不足”。关系准备度权重为独处 20%、行动 15%、情绪 20%、表达 20%、关系 25%；少于 7 条有效记录，或完全没有表达/关系证据时不显示分数。它不是医学量表，不预测任何特定对象、脱单时间或婚姻结果。

## 等级、奖励、Boss 与成就

等级从“信号漂流者”到“双向航行者”，只由正式训练、独立行动、冲动延迟、成熟表达、真实边界、健康连接、最终现实校准等客观行为解锁。等级不会因中断或单日低状态下降。

核心能量、记忆碎片、边界徽章、航行权限只用于成长反馈，不用于付费、抽卡、博彩或人物购买。正式保存记录后才结算；草稿不结算，记录首次结算后再编辑不会新增奖励。Boss 成功按是否完成挑战记录判断，不以对方是否回应或接受为标准；重复完成只获得衰减后的练习反馈。成就仅首次弹出，后续波动或删除记录不取消永久成就。

## 角色原型与图片替换

`src/data/archetypes.ts` 包含 8 种关系原型的男性和女性配置，共 16 份；`src/data/characterImagePrompts.ts` 保存每个角色后续图像生成所需的中英文提示词。原型用于理解相处需要、限制和观察问题，不对应真实人物诊断，也没有颜值、财富、星级、稀有度或可攻略进度。

当前使用 `public/characters/placeholder.svg` 抽象占位立绘，不使用真人或网络随机图片。正式立绘按 `public/characters/<角色ID>/portrait.webp` 放置即可自动替换，无需修改代码；同目录可同时放置 `silhouette.webp` 和 `profile-card.webp` 供后续视图使用。完整路径见 `public/characters/asset-manifest.json`。

## 校准舱隐私

校准舱默认关闭，需要在“设置 → 游戏化模式”主动开启。档案只保存在本机 IndexedDB，建议仅使用代号。校准档案默认不会进入 DeepSeek 负载；AI 请求最多携带“校准舱是否启用”这一布尔上下文，不携带对象档案内容。规则输出被限制为信息不足、低压力沟通、投入高于基础、存在互惠、边界明确应停止、长期不清晰需设置期限六类建议。

## 关闭游戏化

在“设置 → 游戏化模式”关闭“开启完整游戏化”即可回到简洁训练模式。也可以分别关闭剧情、随机事件、成就弹窗和角色原型。关闭不会删除 60 天课程、历史、趋势、AI、导出或任何已保存数据。

## 数据存储

个人记录默认只保存在当前设备的 IndexedDB。应用服务端不持久化日记、训练记录或 AI 分析。清理浏览器数据会导致记录丢失，建议定期导出 JSON 备份。

## Markdown 导出

设置页点击“导出全部Markdown”，生成 `NEON-ANCHOR-YYYY-MM-DD.md`。Markdown 用于阅读归档，按日期从早到晚排序，空字段显示“未记录”。

## JSON 备份恢复

设置页点击“导出JSON备份”，生成 `NEON-ANCHOR-backup-YYYY-MM-DD.json`。新版备份包含训练、游戏化进度、奖励、成就、事件、Boss、工具、剧情、原型和校准档案；仍兼容只包含旧训练表的 v1 备份。导入前会预览记录数量，并支持跳过、覆盖、保留更新时间较新的冲突策略。Markdown 不是无损恢复格式。

## 隐私边界

- 默认不发送自由文本给 AI。
- 邮箱、手机号、URL、连续长数字会脱敏。
- 数据库 ID 不进入 AI 负载。
- 服务端不记录完整请求体。
- AI 不是心理医生，不进行临床诊断，不判断人格或依恋类型。
- DeepSeek 可选接收章节、训练日、五核、当前 Boss、最近成就和校准舱启用状态，但不能发奖励、改等级或决定任何解锁。

## 常见错误

- `401`：DeepSeek API Key 无效。
- `402`：账户余额不足。
- `429`：请求频率过高，稍后重试。
- `500`：DeepSeek 服务异常。
- `503`：服务繁忙、网络异常或未配置 Key。
- AI 返回空内容：不会伪造本地报告，可重试。

## APP_PASSWORD

在 `.env.local` 中设置 `APP_PASSWORD` 后，访问应用会进入 `/lock`。登录成功后服务端设置 HttpOnly Cookie。`/api/ai/*` 会检查会话，POST 请求会做 Origin 检查。

## 清空本地数据

设置页“清空全部数据”中输入 `清空NEON ANCHOR`。该操作会清空记录、AI 报告、草稿、陪练对话和游戏化进度，基础设置与游戏模式偏好保留。

## 已知限制

- 数据是本地优先，不做多设备同步。
- AI 周期报告依赖 DeepSeek 可用性和账户状态。
- 追问只保留最近 6 轮本地记录，不建立无限聊天上下文。
- Service worker 只缓存应用壳和静态资源，不缓存 AI 响应。
- 角色目前为抽象占位资产，高质量半写实人物立绘需要后续按固定文件名生成或设计。
- 本地数据不跨浏览器、设备或隐私模式同步；卸载或清理站点数据前应先导出 JSON。
