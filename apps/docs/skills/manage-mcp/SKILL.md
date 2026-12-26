---
name: manage-mcp
description: 使用 @nuxtjs/mcp-toolkit 1.x 或 nitro-mcp-toolkit 构建、配置和调试 MCP 服务器，涵盖工具、资源、提示词、端点、OAuth 和作用域、事件、可观测性与测试。适用于添加或修改 server/mcp 定义、在 nuxt.config 中配置 mcp、从 0.x 迁移，或排查 MCP 客户端连接、身份验证及发现问题。
---

# Nuxt MCP Toolkit 1.0

使用此技能安装模块、编写工具、资源和提示词、配置端点或排查 Nuxt MCP 服务器的问题。请先检查已安装的版本，本技能介绍的是 1.0 API。独立使用 Nitro 时请使用 `nitro-mcp-toolkit`，两者的定义相同。

## 注意事项

使用 0.x 训练的模型默认会生成已经移除的 API。请对照以下列表检查您编写的每个定义和配置。

- 不要生成 Code Mode、`experimental_codeMode`、`defineMcpHandler`、原始 Zod 结构模式、SDK 的 `ResourceTemplate`/`completable`、`useMcpServer`、`getSdkServer`、依赖隐式上下文的会话、用户输入和日志记录器包装函数、全局 `listMcp*`/`getMcp*` 查询或 SDK 服务器创建钩子。请使用已配置的服务器、共享定义、显式请求事件、应用存储和引擎辅助函数。迁移指南位于 `/getting-started/migration`。
- 内置 MCP Apps 已推迟发布。不要生成 `defineMcpApp`、`useMcpApp`、`@nuxtjs/mcp-toolkit/app` 或用于发现小组件的配置。请将 App 的服务器端逻辑移到普通工具中。
- `oauth` 不是 `nuxt.config.ts` 的选项，模块会拒绝该配置。请在服务器的 `index.ts` 中通过 `defineMcpServer({ oauth })` 配置 OAuth。参阅 [OAuth 设置](references/oauth.md)。
- 原始 Zod 结构本身并非模式，请用 `z.object(...)` 包裹它。如果没有输入，请直接省略 `inputSchema`，不要传入 `z.object({})`。

## 开始使用

安装 `@nuxtjs/mcp-toolkit@beta` 和 Zod 等 Standard Schema 库。请检查已安装的版本，只要 `latest` 仍指向稳定的 0.x 版本，未指定版本的安装就会选择该版本。需要 Nuxt 4.6 或更高版本及 Nitro 服务器构建器。

```ts
export default defineNuxtConfig({
  modules: ['@nuxtjs/mcp-toolkit'],
  mcp: { name: 'My MCP server', version: '1.0.0' },
})
```

在 `server/mcp/{tools,resources,prompts,events}` 下创建默认导出。端点为 `/mcp`，名称和标题来自文件名，事件类型除外，它始终需要设置 `name`。禁用自动导入后，请从 `@nuxtjs/mcp-toolkit/server` 显式导入。

```ts [server/mcp/tools/bmi-calculator.ts]
import { z } from 'zod'
import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'

const bmiOutput = z.object({
  bmi: z.number(),
  category: z.enum(['underweight', 'normal', 'overweight', 'obese']),
})

export default defineMcpTool({
  description: 'Calculate Body Mass Index from height and weight',
  annotations: { readOnlyHint: true, openWorldHint: false },
  inputSchema: z.object({
    heightM: z.number().positive().describe('Height in meters'),
    weightKg: z.number().positive().describe('Weight in kilograms'),
  }),
  outputSchema: bmiOutput,
  handler: ({ heightM, weightKg }) => {
    const bmi = Number((weightKg / (heightM * heightM)).toFixed(2))
    const category = bmi < 18.5 ? 'underweight'
      : bmi < 25 ? 'normal'
        : bmi < 30 ? 'overweight' : 'obese'

    return { bmi, category }
  },
})
```

有输入时，回调接收 `(args, event)`，没有输入时则接收 `event`。对于没有参数的定义，请省略 `inputSchema` 并移除未使用的模式导入。身份信息应保存在请求上下文中，切勿放在多名用户共享的定义中。参阅[工具](references/tools.md)。

## 结果、资源与提示词

工具返回值会自动规范化。`outputSchema` 用于收窄并验证返回类型，请直接返回符合模式的数据。要在使用输出模式的同时返回完整的协议封装，请使用 `toolResult()`。`imageResult` 和 `audioResult` 生成媒体块。抛出的 H3 和 evlog 错误会变成带有相应消息的 `isError` 工具结果。在开发环境之外，其他抛出的错误都会得到 `The tool "<name>" failed on the server.` 响应。返回普通对象时还会携带 `structuredContent`。

资源使用 `uri` 或 `uriTemplate`、顶层 `mimeType`，以及返回文本或资源内容结果的处理程序。模板回调接收 `(uri, variables, event)`。`list` 直接返回描述符。参阅[资源](references/resources.md)。

提示词可以返回一个字符串表示单条用户消息，也可以显式返回 `messages` 结果。没有参数的静态提示词还可以写成 `server/mcp/prompts/<name>.md`。可选的 frontmatter 只允许包含 `name`、`title` 和 `description`，正文会原样作为一条用户消息提供。文件会在构建时内联，文件无效时构建会报 `mcp.INVALID_PROMPT`。如果需要动态建议，请使用带补全回调的 `arguments`。参阅[提示词](references/prompts.md)。

## 缓存与输入示例

使用 Nitro 的 `defineCachedFunction` 缓存可复用的应用函数，保留工具的输入和输出模式。在 Nuxt 4/Nitro 2 中使用 `nitropack/runtime`，在 Nitro 3 中使用 `nitro/cache`。请在处理程序之外定义缓存函数，指定 `name`，以秒为单位设置 `maxAge`，并显式选择 `swr`。将用于选择数据的所有参数都纳入哈希计算，私有结果还需包含已验证的身份。每次调用都必须在执行缓存函数之前进行授权。遵循当前运行环境版本对存储和生命周期的要求。

当前测试版没有工具级的 `cache` 选项，也没有带类型的顶层 `inputExamples` 辅助函数。要提供模式示例，请使用 JSON Schema 注解（Zod 4 中为 `.meta({ examples })`）。`_meta` 是标准 MCP 扩展元数据，但 `_meta.inputExamples` 属于自定义约定，客户端可能忽略它。不要将其描述成必需或受到普遍支持的 API。参阅完整的[工具示例](references/tools.md)。

## 端点与发现

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  modules: ['@nuxtjs/mcp-toolkit'],
  mcp: {
    servers: {
      default: { dir: 'mcp' },
      admin: { dir: 'mcp-admin', auth: './server/mcp-admin/auth.ts' },
    },
  },
})
```

这会挂载 `/mcp` 和 `/mcp/admin`。每台服务器只扫描自己的根目录。路径相对于各 Nuxt 层的服务器目录。主应用会覆盖扩展层中相对路径相同的文件，配置顺序靠前的目录优先。公布的名称或 URI 重复会导致验证失败。

分组和标签用于元数据，不能用于授权。从 `@nuxtjs/mcp-toolkit/servers` 导入生成的端点，并使用普通数组方法筛选 `handler.definitions`。非默认导出的名称来自路由短名称转换成的小驼峰形式。在 Nitro 3 候选发布版（启用了 Nitro v3 的 Nuxt 4.7）中，该入口只为 `mcp` 提供类型。其他服务器请通过处理程序 ID 导入，例如 `import mcpAdmin from '#mcp/mcp-admin/handler'`。参阅[服务器](references/handlers.md)。

在 `<dir>/extensions.ts` 中使用 `defineMcpExtensions([...])` 配置端点扩展（旧名称 `plugins.ts` 和 `defineMcpPlugins` 仍然有效）。例如，使用 `mcpTasks()` 支持 SEP-2663 任务。工具先调用 `canCreateTask(event)`，再通过 `mcpTask(event, { run })` 响应。在无服务器或多实例环境中，请基于持久化驱动传入 `mcpTasks({ storage: useStorage('mcp-tasks') })`，确保每个实例都能响应 `tasks/get`。扩展处于实验阶段，可能在任何版本中变化。端点默认运行在 h3-mcp 上。设置 `engine: 'sdk'`（实验性，需要 `@modelcontextprotocol/server`）可改为使用官方 MCP SDK。该引擎拒绝 h3-mcp 插件，但可以运行 `mcpTasks()` 等工具包扩展。除非用户提出要求，否则不要推荐 SDK 引擎。`auth` 文件默认导出 `defineMcpAuth({ schemes: ['bearer'], validate })` 选项，回调可以读取私有运行时配置。路径从项目根目录解析，支持 Nuxt 别名。运行时验证器应保留自动发现，手动组合的集合仍可使用默认导出 `createMcpHandler(...)` 的普通路由。

## 授权与请求上下文

使用端点的 `oauth` 处理 JWT 访问令牌和受保护资源元数据。`@nuxtjs/mcp-toolkit/oauth/*` 下的提供商连接器返回相同的选项。使用自定义验证器时，请在端点的 `oauth` 选项中传入 `verify`。工具包负责提供受保护资源元数据并验证访问令牌，提供商负责登录、客户端注册和令牌颁发。请测试受众或颁发者错误、令牌过期、作用域缺失以及真实的客户端登录流程。参阅 [OAuth 设置](references/oauth.md)。

定义的 `scopes` 会在调用或应用执行枚举、补全之前检查已验证的 `event.context.oauth` 声明。若要在 OAuth 端点上提供部分无需登录的定义，请设置 `anonymous: true`，并将这些定义标记为 `public: true`，参阅 [OAuth 设置](references/oauth.md)。静态元数据仍会列出。要针对不同调用方隐藏工具（根据角色、套餐或功能开关），请在工具上设置 `enabled: event => boolean`，或在 `index.ts` 中为服务器设置 `toolEnabled: (tool, event) => boolean`。只有两者均允许时才显示工具。调用隐藏的工具会得到 `Tool not found`，`mcp:auth` 钩子会收到标注了 `stage: 'enabled'` 的调用，`definitions` 仍保留完整内容。敏感的目录清单应通过独立端点的身份验证进行保护。不要相信客户端提供的角色请求头或参数中的用户 ID 能够证明身份。

Nuxt 原生中间件先于 MCP 运行，其上下文会传给处理程序。`event.context.mcp` 提供取消、进度、日志和继续执行所需的数据。在服务器上设置 `notifications: true` 可声明支持列表变更和资源更新，并为 `event.context.mcp.notifier` 和 `handler.notify` 保持 `subscriptions/listen` 流打开。引擎的 `notify` 函数仅在当前请求内有效。参阅[中间件](references/middleware.md)。

要观测服务器，请使用 `mcp:request`、`mcp:operation` 和 `mcp:auth` 等 Nitro 钩子，或在 `defineMcpServer` 和 `createMcpHandler` 中使用 `observers`。OpenTelemetry 服务端 span 默认开启，并发送到应用的追踪提供商。在 Vercel 上无需额外安装即可送到 Vercel 的追踪系统。如果应用已安装 `@vercel/otel`，模块会在 `vercel` 预设上注册它。项目需要在 Settings > Tracing 下配置采样规则。`evlog()` 以观察器形式在 `@nuxtjs/mcp-toolkit/evlog` 下提供，使用 `evlog/nuxt` 时会自动启用。请勿在未经脱敏的情况下记录 `operation.arguments` 或原始 `event`。参阅[中间件与钩子](references/middleware.md)。

## 客户端兼容性

保留 `era: 'dual'` 以同时支持新版 `2026-07-28` 和 2025 年版的 Streamable HTTP 客户端。不要声称所有客户端都支持全部功能。普通工具、资源和提示词适用于两种版本，要求补充输入并继续执行的功能需要新版能力。对于旧版客户端，请通过普通参数接收必需的值，或提供明确说明。

使用共享引擎中的 `mcpElicit`、`mcpElicitUrl`、`canRequestInput`、`inputRequired`、`getInputResponses`、`getElicitedContent` 和 `getMissingInputs`。请验证恢复执行时提供的输入。`defineRequestState` 会为状态签名，但不会对其加密，也不能确保只使用一次。请将涉及授权的状态绑定到已验证的身份。

`session: true` 会启用旧版协议会话。需要持久化的应用状态应以已验证的身份为键置于存储中。参阅[状态](references/sessions.md)。

## 验证

使用 DevTools MCP Inspector 启动器或 `@nuxtjs/mcp-toolkit/testing`。测试 `era: 'modern'` 和 `era: 'legacy'` 两种配置、身份验证拒绝、请求上下文和各服务器独立的发现结果。构建真实的 Nuxt 测试应用，用于检查集成、层、流式传输和断开连接。参阅[测试](references/testing.md)和[故障排查](references/troubleshooting.md)。

## 事件（实验性）

`server/mcp/events/` 下的 `defineMcpEvent` 提供 MCP Events 扩展（SEP-3415），支持 Webhook 和轮询投递。添加事件类型、Webhook 存储或 ChatGPT、eve、AI SDK 订阅方之前，请先阅读[事件](references/events.md)。

## 技能（实验性）

服务器无需扩展文件即可通过 MCP 提供智能体技能（SEP-2640）。在 `server/mcp/skills/<path>/` 下为每个技能单独创建一个目录，其中包含一份 `SKILL.md`，其 frontmatter 需包含 `name`（小写，与目录名一致）和 `description`，辅助文件放在旁边。若要提供保存在其他地方的技能，例如仓库的 `skills/` 或 `.agents/skills/`，请设置 `mcp: { skills: ['skills', '.agents/skills'] }`（相对于根目录），无需创建符号链接。文件夹会在构建时内联，技能无效会导致构建失败并报 `mcp.INVALID_SKILL`。对于取决于调用方的技能，请从 `defineMcpServer({ skills: (event) => ... })` 返回 `[{ path, files }]`。文件为字符串或 `Uint8Array`，`SKILL.md` 包含自己的 frontmatter。无需自行计算摘要、生成列表或创建 `skill://` 资源，也不要安装 SDK 的 `SkillsExtension`。工具包在两种引擎上都提供 `skills/list`、`skills/get`、目录读取和文件读取。参阅文档 `/core/skills`。
