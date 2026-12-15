# Sharp 仓库入门概览

> 面向团队后续任务的快速参考。  
> 核对时间：2026-12-15；范围：默认分支 `main` 的代码、配置与文档，并做了本地安装 / 类型检查 / 构建验证。  
> 说明：本次为浅克隆（仅 1 个提交），未基于历史提交做演进分析。

## 1. 项目一句话

Sharp 是面向 K12 与备考场景的答题学习产品：结构化题库 + 章节/知识点双路径练习 + 学习统计与排行 + 宠物养成激励。

仓库是 **pnpm workspace monorepo**，包含：

- **一个后端**：`apps/admin`（Next.js App Router）同时承载管理后台页面与全部业务 API；
- **两个学员端**：`apps/web`（Next.js Web）、`apps/mobile`（Expo / React Native）；
- **一个共享类型包**：`packages/shared`；
- **一个未接入的示例服务**：`apps/api`（Koa）。

## 2. 技术栈

| 层 | 技术 | 关键点 |
|---|---|---|
| Monorepo | pnpm 10（lockfile v9） | `pnpm-workspace.yaml`；React 19.3.0 统一 override；根脚本内部用 `npm run --workspace` |
| 语言 | TypeScript 5.x / 6.x | 各应用均 `strict: true`；无 ESLint / Prettier 配置 |
| Admin / API | Next.js 16.4 App Router、React 19.3 | Ant Design 6、TipTap 富文本、KaTeX、ECharts、xlsx/csv、zod 4、Prisma 5.22、bcryptjs、jsonwebtoken、sharp |
| Web | Next.js 16.4 App Router、React 19.3 | Tailwind CSS 3.4、Radix UI、lucide-react、Redux Toolkit、KaTeX、sanitize-html、Vercel Analytics |
| Mobile | Expo SDK 58、React Native 0.88.1、React 19.3 | React Navigation 7、Redux Toolkit、axios、AsyncStorage、Lottie、expo-image-picker |
| 共享层 | `@sharp/shared` | 类型 + 少量常量/纯函数，`main` 直接指向 `src/index.ts`，由各端转译 |
| 数据库 | Supabase PostgreSQL + Prisma | 42 个 model、1 个 enum；连接串走 pgbouncer（6543），`directUrl` 用于直连 |
| 文件存储 | Supabase Storage REST | service role key 只在 admin 服务端使用；头像/题图/封面/反馈图 |
| 认证 | 自签 JWT（非 NextAuth） | 管理员 7 天；学员 30 天；Web 用 httpOnly Cookie，Mobile 用 AsyncStorage |
| 部署 | Vercel（admin、web）+ EAS（mobile） | admin 的 `vercel.json` 配置宠物饱腹度定时任务 |

## 3. 目录结构

```text
sharp/
├─ apps/
│  ├─ admin/                  # 管理后台 + 全部后端 API（核心）
│  │  ├─ app/
│  │  │  ├─ (admin)/          # 控制台页面：dashboard、users、questions、textbooks、
│  │  │  │                    # grades、articles、notifications、feedback、pets、site-settings
│  │  │  ├─ (auth)/login/     # 管理员登录
│  │  │  └─ api/
│  │  │     ├─ admin/         # 62 个后台接口（Bearer + 权限守卫）
│  │  │     ├─ app/           # 53 个学员端接口（Bearer App token）
│  │  │     └─ cron/          # 1 个定时任务：宠物饱腹度结算/提醒
│  │  ├─ components/          # 后台通用组件（权限、富文本、图表、选择器…）
│  │  ├─ lib/                 # auth、permissions、prisma、schemas、http、query、
│  │  │                       # datetime、pet、notification、storage、site-settings…
│  │  ├─ prisma/              # schema.prisma + 61 个 seed/import/运维脚本
│  │  ├─ proxy.ts             # 仅处理 /api 的 CORS
│  │  └─ vercel.json          # cron 调度
│  ├─ web/                    # 学员 Web（BFF 模式）
│  │  └─ src/
│  │     ├─ app/              # 公开页：/、/login、/articles、/wiki、/leaderboard、/about
│  │     │                    # 登录区：/learn、/account/**
│  │     ├─ app/api/          # /api/auth/*（会话）、/api/app/**（透传代理）、/api/study、/api/revalidate
│  │     ├─ components/       # 按域拆分：learn、pet、wiki、account、notifications…
│  │     ├─ lib/              # auth、learn、pet、feedback、leaderboard、profile、wiki、i18n、theme
│  │     ├─ store/            # Redux store
│  │     └─ proxy.ts          # 受保护页面的登录守卫
│  ├─ mobile/                 # Expo 学员端
│  │  ├─ App.tsx              # 根组件：Redux、主题、启动页、错误边界
│  │  └─ src/
│  │     ├─ navigation/       # Tab + Stack
│  │     ├─ screens/          # auth、home、study、textbook、pet、leaderboard、profile、articles
│  │     ├─ services/api.ts   # 全部接口封装 + mock 兜底
│  │     ├─ stores/           # auth / settings / study
│  │     ├─ components/ hooks/ theme/ i18n/ utils/
│  ├─ api/                    # Koa 最小示例服务（仅 / 与 /questions，未被任何端引用）
├─ packages/shared/           # 跨端类型与少量常量/helper（pet、wiki）
├─ docs/                      # PRD、产品概述、设计稿与截图
├─ pnpm-workspace.yaml
└─ package.json               # 根脚本：admin/web/mobile dev/build、db:*
```

## 4. 核心模块

### 4.1 内容与题库

- **学段/年级**：`Stage` → `Grade`（小学一年级 ~ 大学四年级）。
- **学科**：`Subject`。
- **教材维度**：`Publisher`（人教/苏教…）→ `Textbook`（科目 × 版本 × 年级 × 学期）→ `Chapter`（章 → 节树）。
- **考纲维度**：`KnowledgePoint` 自关联树，与题目多对多。
- **题目**：`Question` + `QuestionOption`，题型 `1 单选 / 2 多选 / 3 判断 / 4 填空`；`source` 区分 exam/textbook/mock/custom；`QuestionTag` 多对多。
- 两条维度互相独立：章节归属看 `Question.chapterId`，知识点归属看 `QuestionKnowledgePoint`。

### 4.2 学习闭环

- `StudyAttempt` 是不可变的学习事实（一次「开始 → 完成」一条），明细在 `StudyAttemptItem`。
- `UserQuestionProgress` 记录每题最近状态/对错次数；`UserDailyStat` 按北京日期聚合。
- 统计、错题、连续天数、排行榜都从上述事实表派生；`unitIndex` 只是取题分页窗口，不承载统计语义。
- 关键实现：`apps/admin/lib/datetime.ts` 的 `beijingDayKey` / `beijingDayRange` 固定北京日界，避免 UTC 服务器把 00:00–08:00 记到前一天。

### 4.3 宠物激励

- 配置：`PetSpecies` → `PetSpeciesStage`（幼年/成长/成熟，含 Lottie/动作资源）、`PetFoodDef`、单行 `PetConfig`。
- 用户侧：`Pet`（等级/经验/饱腹度）、`UserPet`（P0 一人一只）、`PetFoodItem`（背包）、`PetFoodGrant`（发放流水，`clientSessionId` 幂等）、`PetFeedLog`、`PetDailyStat`。
- 定时任务：`GET /api/cron/pet-satiety`，由 `apps/admin/vercel.json` 每天 20:30 UTC（北京 04:30）触发；必须配置 `CRON_SECRET`。

### 4.4 运营内容

- `Article` / `ArticleCategory`：按 `channels`（web/mobile）与发布状态分发。
- `WikiPage`：邻接表 + 派生 `path`，独立内容树，公开只读接口。
- 站内信：`NotificationTemplate` → `Notification`（保存渲染快照）→ `NotificationRead`（广播消息读取时才 fan-out）。
- 反馈：`Feedback` + `FeedbackReply`，正文为服务端清洗后的富文本 HTML，并派生 `contentText` / `images`。
- 站点设置：单行 `SiteSetting` + `SiteSettingRevision`（最近 20 条审计），Web 通过公开接口读取。

### 4.5 权限

- 代码清单为准：`apps/admin/lib/permissions.ts`，模块 × `read/write`，超级管理员用通配符 `*`。
- 内置角色：`super` / `teacher` / `editor` / `viewer`；数据库只存角色与权限分配。
- 后端：`requirePermission(request, resource)` 按 HTTP 方法推导 read/write，并以数据库当前 `roleId` 为准（30s 权限缓存）。
- 前端：`NAV_PERMISSIONS` 控制菜单与路由回退，`usePermissions` 从 `/api/admin/auth/me` 拉取身份。

### 4.6 三端调用关系

```text
Mobile ──Bearer(App JWT)──────────────► apps/admin  /api/app/**
Web 浏览器 ──httpOnly Cookie──► apps/web BFF ──Bearer(App JWT)──► apps/admin /api/app/**
Web 公开页（SSR）──────────────────────► apps/admin  /api/app/**（只读内容）
Admin 浏览器 ──Bearer(Admin JWT, localStorage)──► apps/admin /api/admin/**
```

- Web 的 `/api/app/[...path]` 是统一透传代理：Cookie → Bearer，写请求额外做同源校验。
- Web 的 `/api/auth/*` 负责登录换 Cookie、注销、会话校验；浏览器永远拿不到 App JWT。
- Admin 的 `proxy.ts` 只处理 `/api/**` 的 CORS（允许 localhost、内网网段、`*.whoitao.top`）。

## 5. 入口文件

| 端 | 入口 | 说明 |
|---|---|---|
| Admin 页面 | `apps/admin/app/layout.tsx` | 服务端解析语言/主题；`(admin)/layout.tsx` 是登录态与权限外壳 |
| Admin 首页 | `apps/admin/app/page.tsx` | 服务端重定向到 `/dashboard` |
| Admin API | `apps/admin/app/api/**/route.ts` | 116 个 Route Handler（62 admin + 53 app + 1 cron） |
| Admin CORS | `apps/admin/proxy.ts` | Next 16 的 proxy（等价 middleware） |
| Web 页面 | `apps/web/src/app/layout.tsx` | 站点设置、i18n、主题、维护开关、Analytics |
| Web 守卫 | `apps/web/src/proxy.ts` + `src/lib/auth/routes.ts` | 未登录访问 `/learn`、`/account` 直接 307 到 `/login` |
| Web BFF | `apps/web/src/app/api/app/[...path]/route.ts` | 会话透传；`/api/auth/*` 负责 Cookie |
| Mobile | `apps/mobile/index.js` → `App.tsx` | `registerRootComponent`；启动时恢复登录态与设置 |
| Mobile 导航 | `apps/mobile/src/navigation/AppNavigator.tsx` | 未登录 Auth Stack，登录后 Tab + Stack |
| 共享类型 | `packages/shared/src/index.ts` | 导出 `./pet`、`./wiki` |
| 示例服务 | `apps/api/src/index.ts` | Koa，仅 `/` 健康检查与 `/questions` |

## 6. 本地启动 / 构建 / 测试

### 6.1 前置条件

- **Node.js ≥ 20.9**（Next 16 要求；根 `package.json` 的 `engines: >=18` 已过时）。
- **pnpm 10**（仓库用 `workspace:*` 协议，**不要用 `npm install`**）。
- 可访问的 PostgreSQL（Supabase）与 Supabase Storage（头像/图片功能需要）。
- 移动端需要 Xcode / Android SDK 或 Expo Go；EAS 构建需要 Expo 账号。

### 6.2 安装

```bash
pnpm install
pnpm --filter @sharp/admin db:generate   # 生成 Prisma Client；首次类型检查前必须执行
```

### 6.3 环境变量

仓库没有统一的 env 模板，变量分散在四处：

| 位置 | 被谁读取 | 常用变量 |
|---|---|---|
| 根 `.env` | admin/web/mobile 的 **dev/start 脚本**会 `source` 它 | `DATABASE_URL`、`DIRECT_URL`、`ADMIN_JWT_SECRET`、`APP_JWT_SECRET`、`SUPABASE_URL`、`SUPABASE_SERVICE_ROLE_KEY`、`SUPABASE_AVATAR_BUCKET`、`REVALIDATE_SECRET`、`WEB_REVALIDATE_URL`、`CRON_SECRET`、`PORT_ADMIN/PORT_WEB/PORT_MOBILE` |
| `apps/web/.env(.local)` | Next 自动加载（build/start） | `ADMIN_API_BASE`、`WEB_ALLOWED_ORIGINS`、`NEXT_PUBLIC_SITE_URL`、`SUPABASE_URL`、`REVALIDATE_SECRET` |
| `apps/mobile/.env(.local)` | Expo 自动加载 | `EXPO_PUBLIC_API_BASE_URL`、`EXPO_PUBLIC_SUPABASE_URL` |
| `apps/admin/.env` | Prisma CLI / Next 自动加载 | `DATABASE_URL`、`DIRECT_URL`（`db:*` 命令需要） |
| `apps/api/.env` | `dotenv/config` | `DATABASE_URL`、`PORT_API` |

注意事项：

- **`db:*` 脚本不会 source 根 `.env`**：它们在 `apps/admin` 目录执行，Prisma 只找 `apps/admin/.env` 或 `apps/admin/prisma/.env`。最省事的做法是把根 `.env` 复制/软链到 `apps/admin/.env`，或在执行前手动 `export`。
- `ADMIN_JWT_SECRET` / `APP_JWT_SECRET` 缺失时是 **fail-closed**：启动会告警，登录/鉴权直接不可用。
- Mobile 的 `EXPO_PUBLIC_API_BASE_URL` 缺失时会回落到 **线上** `https://admin.sharp.whoitao.top/`，本地开发要显式配置为 `http://localhost:3001`。

### 6.4 数据库

```bash
pnpm db:generate          # prisma generate（apps/admin）
pnpm db:push              # 直接同步 schema，不产生 migration
pnpm db:seed              # 破坏性 seed：清空业务数据；NODE_ENV=production 时拒绝执行
pnpm --filter @sharp/admin exec tsx prisma/create-admin.ts   # 新建管理员，随机密码只打印一次
```

- Schema 唯一来源：`apps/admin/prisma/schema.prisma`；`apps/api` 也从这里生成。
- 仓库 **没有 `prisma/migrations`**，当前是 `db push` 工作流。
- seed 脚本很多（61 个），按年级/学科拆分；`db:seed` 只跑主 seed，其他需单独执行。

### 6.5 启动（默认端口）

| 端 | 命令 | 端口 | 说明 |
|---|---|---|---|
| Admin | `pnpm admin:dev`（或 `cd apps/admin && pnpm dev`） | 3001（`PORT_ADMIN`） | 先 `prisma generate` 再 `next dev`；会 source 根 `.env` |
| Web | `pnpm web:dev`（或 `cd apps/web && pnpm dev`） | 3022（`PORT_WEB`） | 依赖 admin API 的 `ADMIN_API_BASE` |
| Mobile | `pnpm mobile:dev`（或 `cd apps/mobile && pnpm dev`） | 8081（`PORT_MOBILE`） | Expo Go；真机可在 `apps/mobile` 下用 `pnpm ios` / `pnpm android` |
| API（可选） | `cd apps/api && pnpm dev` | 3002（`PORT_API`） | 示例服务，与主业务无关 |

Web 与 Admin 的最小联调顺序：先起 admin（3001），再起 web；Web 服务端会请求 admin 的 `/api/app/**`。

### 6.6 构建与发布

```bash
pnpm admin:build     # prisma generate + next build
pnpm web:build       # next build（不会 source 根 .env）
cd apps/mobile && pnpm buildAndroidLocal           # EAS 本地构建 preview APK
cd apps/mobile && pnpm buildAndroidLocalProduction # EAS 本地构建 production
```

- Admin 构建已在本机验证通过；`next.config.js` 设置了 `typescript.ignoreBuildErrors: true`，**构建通过不代表类型正确**。
- Web 构建在本次沙箱中两次失败：静态生成阶段若干页面 60s 超时；改用本地 stub 的 `ADMIN_API_BASE` 后通过。构建期会请求 admin API 且没有超时保护，接口不可达/过慢时就会触发——**构建环境必须能稳定访问 `ADMIN_API_BASE`**。
- Mobile 发布走 EAS；`apps/mobile/eas.json` 有 development / preview / production 三套 profile。

### 6.7 测试与验证现状

仓库 **没有自动化测试、没有 CI、没有 ESLint/Prettier 配置**。README 约定的验证方式是逐端 `tsc --noEmit`，但本次实测并非全绿：

| 命令 | 结果（2026-12-15） |
|---|---|
| `cd apps/web && pnpm exec tsc --noEmit` | ✅ 通过 |
| `cd packages/shared && pnpm typecheck` | ✅ 通过 |
| `cd apps/api && pnpm exec tsc --noEmit` | ✅ 通过（先 `db:generate`） |
| `cd apps/admin && pnpm exec tsc --noEmit` | ❌ 22 个错误，全部在 `prisma/*.ts`（seed/import 脚本：ES2017 target 与 BigInt、Prisma 类型不匹配）；`app/components/lib` 业务代码无错 |
| `cd apps/mobile && pnpm exec tsc --noEmit` | ❌ 先被 TS 6 的 `baseUrl` 弃用错误（TS5101）挡住；加 `--ignoreDeprecations 6.0` 后仍有 32 个真实类型错误（RN 0.88 类型变化等） |

因此建议：

- 改 Admin 业务代码后，至少确认 `tsc` 输出里 **没有 `app/`、`components/`、`lib/` 的错误**；或临时排除 `prisma/`。
- 改 Mobile 代码前先接受基线不干净的事实，避免把既有错误当成自己的回归。

## 7. 代码规范与约定

### 7.1 通用

- 全部 TypeScript strict；组件/页面 PascalCase，`lib` 与路由目录 kebab-case；React 组件使用函数组件 + hooks。
- 路径别名：Admin `@/* → apps/admin/*`；Web `@/* → apps/web/src/*`；Mobile `@/* → apps/mobile/src/*`。
- 注释以中文为主，习惯解释「为什么」而非「做了什么」；没有统一格式化工具，Admin/Web 用双引号，Mobile 用单引号。
- 类型尽量收敛到 `packages/shared`；但 **Web 并未依赖该包**，类型是手工同步的（`apps/web/src/lib/wiki/api.ts` 有注释说明）。

### 7.2 API 约定

- Route Handler 顺序：**鉴权 → 参数校验 → Prisma → `NextResponse.json`**。
- Admin 接口：`requirePermission(request, "questions")` 等；写操作按 HTTP 方法自动要求 `write`。业务校验集中在 `lib/schemas.ts`（zod）。
- 学员接口：`requireAppUser(request)`；多数路由是手写参数校验，**没有使用 zod**。
- 错误响应统一 `{ error: string }`；Admin 侧用 `handleRouteError` 把 zod / Prisma P2025/P2002/P2003 映射为 400/404/409/500，不向客户端泄露堆栈。
- 响应包裹并不统一：有 `{ items, total, page, pageSize }`、`{ data, total }`、`{ entries }`、`{ stages }` 等多种形态，新增接口时要对齐对应客户端解析。
- BigInt 主键在序列化边界统一转字符串（`id.toString()`），客户端类型里都是 `string`。

### 7.3 数据与时间

- 内容表多用 BigInt 自增主键；用户/管理员/宠物等用 UUID。
- 数据库存 UTC；展示与按日聚合固定按 `Asia/Shanghai`。**不要用 `new Date().setHours(0,0,0,0)` 取日界**，用 `beijingDayKey` / `beijingDayRange`。
- 学习事实不可变；统计从事实表派生，不在 `StudyAttempt` 上做覆盖更新。

### 7.4 前端约定

- Admin：全部页面是 `"use client"`，通过 `fetch` 调自己的 `/api/admin/**`，token 放 `localStorage`；UI 用 Ant Design token，语言/主题/分页大小由 Context 管理。
- Web：默认 Server Component；交互面板加 `"use client"`；受保护页面的登录判断只写在 `lib/auth/routes.ts`，不在页面里重复。
- Mobile：全局状态用 Redux Toolkit（auth/settings/study），其余用局部 state；主题色与 Web 的 CSS 变量保持同一套色板。
- i18n：三端各自维护 `zh.ts` / `en.ts` 字典，key 用点号路径；Web/Admin 首屏由服务端按 Cookie / `Accept-Language` 决定语言，避免闪烁。

### 7.5 权限与安全约定

- 新增后台模块时，同时改：`PermissionResource`、`PERMISSION_GROUPS`、`NAV_PERMISSIONS`、对应接口的 `requirePermission`。
- 角色变更后旧 token 不失效，但 `requirePermission` 每次以数据库当前角色为准，并主动失效 30s 权限缓存。
- 服务端密钥（`SUPABASE_SERVICE_ROLE_KEY`、JWT secret、`CRON_SECRET`）只允许出现在 Admin 服务端，不能加 `NEXT_PUBLIC_` / `EXPO_PUBLIC_`。

## 8. 风险点（按优先级）

### 高

1. **验证基线不干净，且没有测试/CI/静态检查**
   - 无任何 `*.test.*` / `*.spec.*`；无 `.github/workflows`；无 ESLint/Prettier。
   - Admin `tsc` 有 22 个既有错误（seed 脚本）；Mobile 有 32 个既有类型错误，且 TS 6 的 `baseUrl` 弃用会直接中断命令。
   - 建议：先建立「按 app 的 typecheck 白名单」和最小 CI，再谈重构。

2. **Prisma 没有 migration 历史**
   - 只有 `schema.prisma` + `db push`；生产改表无法审计、无法回滚，容易出现环境漂移。
   - 建议：新改动优先补 `prisma migrate dev` 生成的 migration，至少对生产变更保留 SQL 审计（`prisma/sql` 目前只有一份手工 SQL）。

3. **环境变量分散且文档缺失**
   - 没有 `apps/admin/.env.example`；`db:*` 不读根 `.env`；Web/Mobile 的 env 模板与实际回落行为不完全一致。
   - 后果：新人最容易卡在「`prisma db push` 找不到 DATABASE_URL」「Mobile 本地连到线上」「Web 构建卡住」。
   - 建议：补一份根级 `.env.example` 与启动 checklist，统一 `ADMIN_API_BASE`、`DATABASE_URL` 的注入方式。

### 中

4. **认证与账号生命周期**
   - Admin JWT 存 `localStorage`（7 天），XSS 可直接窃取；学员 JWT 30 天、无刷新/吊销机制。
   - `/api/app/**` 只校验 JWT 签名，不复查用户状态；只有登录与 `/api/app/auth/session` 检查 `status`。禁用用户后，其旧 token 在移动端仍可继续调用。
   - 学员登录/注册接口**没有限流**（仅管理员登录有内存限流：账号 5 次/15 分钟、IP 20 次/15 分钟）。
   - 建议：为学员接口补状态校验/短 token/刷新机制；把限流换成共享存储（Redis）后再上多实例。

5. **Mobile 的静默 mock 兜底**
   - `apps/mobile/src/services/api.ts` 大量 `catch` 返回 mock 数据；部分写操作注释为「silently succeed in mock mode」。
   - 后果：后端故障时页面看起来正常，但数据是假的、写入没发生，排查成本高。
   - 建议：仅在显式开发开关下启用 mock；生产至少上报错误并给出可见提示。

6. **接口契约漂移**
   - 响应包裹不统一（`items` / `data` / `entries` / `stages`）；Web 不依赖 `@sharp/shared`，类型手工同步；Admin 只对 wiki 等少量模块用了 shared。
   - 建议：新增接口先定 DTO 并放进 shared；至少在一个地方集中维护分页响应类型。

7. **构建稳定性**
   - Web 构建在静态生成阶段会请求 `ADMIN_API_BASE`，且 fetch 没有超时；本次沙箱中默认线上地址导致多个页面 60s×3 超时，换本地 stub 后通过。
   - Admin 构建 `typescript.ignoreBuildErrors: true`，类型错误不会阻断发布。
   - 建议：给构建期 fetch 加超时/回退；CI 中单独跑 tsc；Vercel 构建前确保 API 可达。

### 低 / 仓库卫生

8. **`apps/api` 是未接入的示例服务**
   - 只有 `GET /` 与 `GET /questions`，没有任何客户端引用；与主后端重复依赖 Prisma，容易误导新人。确认无用途后可删除或明确标注「示例」。

9. **根目录噪声与文档过期**
   - 根 `app.json` 是空的 `{"expo":{}}`，根 `eas.json` 与 `apps/mobile/eas.json` 重复；实际生效的是 `apps/mobile` 下的配置。
   - README 的文档链接指向 `/Users/liuchangtao/...` 绝对路径，且 `account-and-settings.md` 等文件并不存在。
   - `apps/mobile/README.md` 仍写 Expo SDK 51、`npm install`、`localhost:3001`，与实际的 Expo 58 / pnpm / 线上回落不一致。

10. **配置残留**
    - `.npmrc` 的 `patchedDependencies` 指向 `patches/react-native-screens+4.11.1.patch`，该文件不存在，且实际版本是 4.30.1；当前 pnpm 安装未报错，但属于随时可能踩到的残留。
    - 根 `engines.node >= 18` 与 Next 16 要求不符；没有 `packageManager` 字段固定 pnpm 版本。

11. **多实例下的内存态**
    - `lib/cache.ts`（统计缓存）与 `lib/rate-limit.ts`（登录限流）都是进程内 Map；Serverless/多实例下缓存不共享、限流阈值会被放大。代码注释已说明，但上线扩容前需要替换。

12. **宠物/Cron 运维依赖**
    - `/api/cron/pet-satiety` 依赖 `CRON_SECRET` 与 Vercel Cron；本地不会自动跑。饱腹度衰减、饥饿提醒、免衰减窗口都按北京时间计算，改逻辑时要同时验证跨日与跨时区。

## 9. 建议的阅读顺序

1. [产品概述](product-overview.md) / [PRD](PRD.md) —— 先建立业务与术语（教材、章节、知识点、宠物）。
2. [schema.prisma](../apps/admin/prisma/schema.prisma) —— 42 个 model 是理解业务的最快入口。
3. [permissions.ts](../apps/admin/lib/permissions.ts) + [middleware.ts](../apps/admin/lib/middleware.ts) —— 后台权限与两类 token 的鉴权方式。
4. [questions/route.ts](../apps/admin/app/api/admin/questions/route.ts) —— 典型 Admin 接口：守卫、zod、分页、BigInt 序列化。
5. [study/finish/route.ts](../apps/admin/app/api/app/study/finish/route.ts) —— 学员核心写链路：结算、进度、日统计、宠物发放。
6. [web layout.tsx](../apps/web/src/app/layout.tsx) + [BFF 代理](../apps/web/src/app/api/app/%5B...path%5D/route.ts) —— Web 的 SSR、会话与透传模型。
7. [App.tsx](../apps/mobile/App.tsx) + [AppNavigator.tsx](../apps/mobile/src/navigation/AppNavigator.tsx) —— 移动端启动与导航结构。
8. [shared/index.ts](../packages/shared/src/index.ts) —— 跨端类型契约（注意 Web 未使用）。

## 10. 常用命令速查

```bash
# 安装 & 生成
pnpm install
pnpm --filter @sharp/admin db:generate

# 数据库（确保 apps/admin/.env 可读到 DATABASE_URL / DIRECT_URL）
pnpm db:push
pnpm db:seed
pnpm --filter @sharp/admin exec tsx prisma/create-admin.ts

# 开发
pnpm admin:dev      # http://localhost:3001
pnpm web:dev        # http://localhost:3022
pnpm mobile:dev     # Expo，8081

# 构建
pnpm admin:build
pnpm web:build

# 类型检查（现状见 6.7）
cd apps/admin  && pnpm exec tsc --noEmit
cd apps/web    && pnpm exec tsc --noEmit
cd apps/mobile && pnpm exec tsc --noEmit
cd packages/shared && pnpm typecheck
```
