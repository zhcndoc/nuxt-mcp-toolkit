# 迁移与故障排查 — 1.0

Nuxt MCP Toolkit 1.0 通过 `nitro-mcp-toolkit` 和 h3-mcp 处理协议。Nuxt 提供自动发现、层、自动导入和开发工具。需要 Nuxt 4.6 或更高版本，运行在 Nitro 2 或 Nitro 3 上（包括 Nuxt 4.7 使用的 `3.0.261103-rc`）。1.0 系列处于测试阶段，各测试版之间的 API 仍可能发生变化。

目录

- 模式与回调
- 端点
- 资源和提示词
- 授权与目录清单
- 状态与客户端兼容性
- 保留输出模式，并将缓存移至服务
- 已移除的运行时辅助函数
- MCP Apps 推迟发布
- 将处理程序移入工具
- 验证迁移后的应用

## 模式与回调

请用 `z.object(...)` 包裹原始 Zod 结构。如果使用原始结构，或模式库无法转换为 JSON Schema 的模式（例如 Valibot 的 `toLowerCase` 操作），端点会对每个请求返回 `mcp.INVALID_DEFINITIONS`，其中会指明定义和文件。请使用受支持的完整 Standard Schema 实现。有输入模式时，回调接收 `(args, event)`，否则接收 `event`。

```diff
-inputSchema: { id: z.string() },
-handler: (args, extra) => ...,
+inputSchema: z.object({ id: z.string() }),
+handler: (args, event) => ...,
```

`event.context.mcp` 提供协议上下文、请求取消、进度和日志功能。使用 `event.context.mcp.notifier.toolsChanged()` 广播目录清单变更。`notify` 仍然是引擎的请求通知函数。请从已验证的请求上下文中读取身份，避免在共享定义中捕获身份信息。

带有 `outputSchema` 的工具会直接返回符合模式的数据。要使用显式协议封装（包括 `isError` 结果），请使用 `toolResult(...)`。只要存在输出模式，普通对象就始终表示模式数据。

## 端点

用 `mcp.servers` 中的具名服务器替换 `defineMcpHandler` 配置文件：

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  modules: ['@nuxtjs/mcp-toolkit'],
  mcp: {
    servers: {
      default: { dir: 'mcp' },
      admin: {
        dir: 'mcp-admin',
        auth: './server/mcp-admin/auth.ts',
      },
    },
  },
})
```

将 `server/mcp/handlers/admin/{tools,resources,prompts}` 移至 `server/mcp-admin/{tools,resources,prompts}`。移除旧的 `index.ts` 处理程序配置文件。每个端点只在自己的根目录中发现定义。`defaultHandlerStrategy` 和全局处理程序归属筛选器都已移除。

若要在运行时验证身份，请引用一个默认导出 `defineMcpAuth({ validate })` 选项的文件，详见[运行时身份验证](https://mcp-toolkit.nuxt.dev/1.x/servers/server-file#a-separate-auth-file)。其他回调或显式定义集合可以在普通 Nuxt 路由中使用 `createMcpHandler(...)`。原生 Nuxt 中间件在引擎之前运行，其上下文会传递给定义。

## 资源和提示词

用 `uriTemplate` 代替 SDK 的 `ResourceTemplate`。模板的 `list` 直接返回描述符。资源的 `mimeType`、`icons` 和 `_meta` 均为顶层字段。请用显式的 URI 和处理程序或 Nitro 服务器资源替换 `file` 简写。

提示词返回的字符串会成为用户消息。要使用助手角色，请显式返回 `messages` 结果。请用带补全回调的 `arguments` 条目替换 `completable()`。

## 授权与目录清单

`enabled(event)` 已移除。请将敏感目录清单放在独立进行身份验证的端点上。使用已验证的 OAuth 声明和定义中的 `scopes` 来授权调用、枚举和补全。如果只要求作用域，仍会列出静态元数据。

从 `@nuxtjs/mcp-toolkit/servers` 导入生成的服务器，并读取其 `definitions` 数组。使用普通数组操作筛选摘要。`listMcp*` 和 `getMcp*` 查询辅助函数已移除。`X-MCP-Tools` 仍可缩小客户端选择工具的范围，但不会授予访问权限。

在各服务器的 `index.ts` 中通过 `defineMcpServer({ oauth })` 配置 OAuth。模块会拒绝 `nuxt.config.ts` 中的 `mcp.oauth`。模块负责挂载受保护资源元数据并验证绑定到资源的访问令牌。提供商登录和令牌颁发仍由授权服务器负责。参阅 [OAuth 设置](https://mcp-toolkit.nuxt.dev/1.x/authentication/oauth)。

## 状态与客户端兼容性

使用 `session: true` 启用旧版引擎会话。新版客户端使用请求上下文和续执行机制。需要持久化的应用状态请按已验证的用户或租户身份保存，避免依赖特定的 MCP 连接。旧的会话存储辅助函数已移除。

默认的 `era: 'dual'` 同时支持新版和 2025 年版 Streamable HTTP 客户端。普通工具、资源和提示词都能在两种模式下使用。要求补充输入后继续执行的流程需要新版能力，请为旧版客户端提供普通参数或说明。不要假设所有客户端都支持交互式请求。

续执行辅助函数适用于所有引擎。请使用 `defineRequestState` 为状态签名，验证恢复执行时的输入，并再次授权操作。持有签名状态的调用方可以查看其内容，且系统不会自动限制为仅使用一次。

## 保留输出模式，并将缓存移至服务

仍然支持 `outputSchema`，包括返回类型推断和运行时验证。请使用 `z.object({ total: z.number() })` 等完整模式，直接返回符合模式的数据。没有参数的工具请省略 `inputSchema`，不要添加 `z.object({})`。

将单个工具上的 `cache: '10m'` 改为使用 Nitro 缓存的应用函数，设置 `maxAge: 600` 秒，并显式指定 `swr`。将函数放在处理程序外，调用前检查当前授权。对于私有数据，请将已验证的身份纳入缓存键。参阅[完整的产品缓存示例](https://mcp-toolkit.nuxt.dev/1.x/advanced/runtime/caching#cache-public-data)。

JSON Schema 的 `examples` 注解可描述期望的输入。Zod 4 通过 `.meta({ examples })` 输出此注解。关于模式示例、自定义 `_meta.inputExamples` 和 MCP 元数据的区别，请参阅[注解与元数据](https://mcp-toolkit.nuxt.dev/1.x/core/tools/annotations-metadata)。

## 已移除的运行时辅助函数

- Code Mode 和 `experimental_codeMode`。如果没有其他功能需要 `secure-exec`，请将其移除。
- `useMcpServer`、`getSdkServer`、直接通过 SDK 注册的方式以及 SDK 回调的额外参数类型。
- `useMcpSession` 和 `invalidateMcpSession`。请显式使用应用存储。
- `useMcpElicitation`。请使用引擎中带有能力检查的输入请求辅助函数。
- `useMcpLogger`。请使用 `event.context.mcp.log` 记录客户端日志，使用内置追踪功能、`evlog()` 观察器或自定义观察器进行服务器诊断。
- `mcp:server:created`、`mcp:config:resolved` 和 `mcp:definitions:paths`。
- 单个定义上的 `cache: '5m'`。请使用 Nitro 工具函数缓存应用服务。

已配置的端点仍然可以使用 `mcp:tool:called`，以及 `mcp:request`、`mcp:operation` 和 `mcp:auth` 钩子。`onToolCall` 已由 `observers` 取代。监听器或观察器的错误会记录到日志，不再传给调用方。请使用内置追踪或 `evlog()` 观察器进行服务器诊断。协议日志功能已弃用。旧的带类型的 `inputExamples` 辅助选项当前不可用。一般文档说明请使用模式示例，仅当客户端集成要求使用自定义约定时才使用 `_meta.inputExamples`，该字段并非标准 MCP 输入示例字段。

## MCP Apps 推迟发布

1.0 测试版专注于工具、资源、提示词、身份验证、流式传输和 MCP 客户端兼容性。内置 MCP Apps 支持已推迟发布。

测试版移除了以下内容：

- `defineMcpApp` 和 `McpApp*` 类型。
- `useMcpApp` 和 `@nuxtjs/mcp-toolkit/app` 入口。
- `mcp.apps` 和 `mcp.appsDir` 配置。
- 自动发现 `app/mcp/*.vue`、打包 Vue 小组件以及与宿主通信的组合式函数。

`app/mcp` 下的文件不再生成工具或 `ui://mcp-app/*` 资源。请移除内置集成的配置和导入。

## 将处理程序移入工具

将每个 `defineMcpApp` 处理程序中的服务器端逻辑移到 `server/mcp/tools` 下的文件中。工具返回普通的 MCP 数据：

```ts [server/mcp/tools/status.ts]
import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpTool({
  description: 'Read the current status',
  handler: async () => ({ status: 'ready' }),
})
```

客户端可以像普通工具一样调用 `status`。测试版不会为它的结果生成或渲染 Vue 小组件。

通用资源和自定义元数据仍然可用。Apps 将来可能作为单独审查的集成重新推出。需要现有内置小组件集成的应用可以继续使用 0.x 版本，另行测试新版。

## 验证迁移后的应用

运行 Nuxt 准备命令和类型检查器，然后使用新旧客户端测试构建后的应用。请覆盖作用域、私有数据所有权、错误或过期的令牌、资源枚举、提示词补全、流式传输断开连接以及交互能力的回退方案。参阅[测试](https://mcp-toolkit.nuxt.dev/1.x/advanced/tooling/testing)。
