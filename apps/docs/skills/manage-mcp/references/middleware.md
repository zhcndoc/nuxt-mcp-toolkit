# 中间件与钩子 — 1.0

## 运行普通服务器中间件

Nuxt 中间件先于 MCP 端点运行。适配器会在共享请求事件上保留其上下文。

```ts [server/middleware/request-timing.ts]
import { defineEventHandler } from 'nuxt/server'

export default defineEventHandler((event) => {
  event.context.requestStartedAt = performance.now()
})
```

应用的身份验证服务也可以填充已验证的上下文。切勿根据未经验证的角色请求头、传入的用户 ID 或任意元数据推断授权。

## 验证 MCP 端点的请求身份

```ts [server/mcp/index.ts]
import { defineMcpServer } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpServer({
  oauth: { issuer: 'https://auth.example.com' },
})
```

端点的 OAuth 会在运行操作前验证访问令牌。在工具、资源和提示词上定义必需的 `scopes`，并将私有应用查询限制在当前已验证的身份下。也可以通过静态 `auth.tokens` 列表提供端点凭据。

如果原生中间件阻止访问发现元数据或替换 401 质询，OAuth 客户端可能无法发现授权服务器。请确保受保护资源元数据可公开发现，并让端点的 OAuth 集成生成质询。

## 读取显式传入的 MCP 事件

```ts [server/mcp/tools/request-language.ts]
import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpTool({
  description: 'Read this request language preference',
  handler: event => ({ language: event.req.headers.get('accept-language') }),
})
```

有输入的工具接收 `(args, event)`，没有输入的工具接收 `event`。即使在 Nitro 2 主机上，MCP 事件也使用 H3 v2，因此请从 `event.url`（URL、源地址、查询）和 `event.req.headers` 读取请求，并在不传入事件的情况下调用 `nuxt/server` 中的 `useRuntimeConfig()`。在使用 Nitro 2 的 Nuxt 4 上，`getRequestURL(event)`、`getHeader(event, name)` 和 `useRuntimeConfig(event)` 等 H3 v1 辅助函数无法通过类型检查（`TS2345`）。`nuxt/server` 中的事件辅助函数可以通过类型检查，但底层仍然是 H3 v1。两者都会读取 `event.node`，该属性仅在请求通过 HTTP 到达时存在，因此在 `createMcpTestClient` 和 `handler.fetch()` 下会抛出错误。请将提取出的值传给应用服务和仅支持 H3 v1 的库，不要传入事件或使用类型断言强制转换。参阅 [H3 v1 与 v2](https://mcp-toolkit.nuxt.dev/1.x/advanced/runtime/request-context#h3-v1-and-v2)。

旧端点的 `middleware(event, next)` 选项和 `extractToolNames` 辅助函数均已移除。请使用原生中间件处理运行环境的通用需求，通过端点身份验证控制访问，并通过[钩子与观察器](https://mcp-toolkit.nuxt.dev/1.x/observability/hooks-observers)收集操作指标。在回调中读取协议上下文，不要在中间件中消耗请求体。

## 观察请求和调用

配置的端点会调用以下 Nitro 运行时钩子，包括 `mcp:request`、`mcp:request:end`、`mcp:operation`、`mcp:operation:end`、`mcp:auth` 和 `mcp:tool:called`。h3-mcp 和 SDK 引擎的触发方式相同。在 Nuxt 4/Nitro 2 应用中：

```ts [server/plugins/mcp-metrics.ts]
import { defineNitroPlugin } from 'nitropack/runtime'

export default defineNitroPlugin((app) => {
  app.hooks.hook('mcp:operation:end', ({ operation, end }) => {
    console.info({ method: operation.method, name: operation.name, outcome: end.outcome, durationMs: end.durationMs, responseBytes: end.responseBytes })
  })
})
```

`end.responseBytes` 是结果以 JSON 表示时的 UTF-8 字节数，`end.estimatedResponseTokens` 是该字节数除以 4 后向上取整的值。用它们可以找出哪些工具的结果占用了智能体的大量上下文。

在 Nitro 3 上，请使用 `nitro` 中的 `definePlugin` 注册同样的钩子。

`end.outcome` 可以是 `success`、`tool_error`（返回了 `isError`）、`error`（处理程序抛出错误，`end.error` 是原始值）、`refused`（缺少作用域）、`cancelled` 或 `input_required`。`operation.arguments` 是用户数据，写入日志前应先脱敏。载荷不会携带凭据，但 `event` 包含原始请求头，因此绝不能将整个 `event` 写入日志。监听器出错时会记录日志，不会将错误传给客户端。

## 观察组合路由或索引文件

组合路由不会调用 Nitro 钩子。它可以接受观察器，端点 `index.ts` 中的 `defineMcpServer` 也可以：

```ts [server/mcp/index.ts]
import { defineMcpObserver, defineMcpServer } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpServer({
  observers: [defineMcpObserver({
    name: 'metrics',
    operation: operation => ({ end: ({ outcome, durationMs }) => console.info({ name: operation.name, outcome, durationMs }) }),
  })],
})
```

`createMcpHandler({ ..., observers: [metrics] })` 接受相同的数组。`onToolCall` 已由 `observers` 取代。

内置观察器中，`@nuxtjs/mcp-toolkit/evlog` 中的 `evlog()` 会将 MCP 字段写入 evlog 宽事件。安装 `evlog/nuxt` 后默认启用，通过 `mcp: { evlog: false }` 可将其关闭。工具包内置 OpenTelemetry span 支持，每条 MCP 消息生成一个服务端 span，发送到应用的追踪提供商，或在 Vercel 上未配置提供商时直接发送到 Vercel 的追踪系统。可用 `mcp: { tracing: { captureArguments, captureResult, route } }` 或 `tracing: false` 配置，`@nuxtjs/mcp-toolkit/otel` 中的 `otel()` 为这些选项提供类型。这两种方式都需要主动开启参数和结果采集。`mcp: { intent: true }`（或 `defineMcpServer`/`createMcpHandler` 上的 `intent`）会为每个工具公布一个可选的 `context` 参数，在验证和处理程序运行前移除该参数，脱敏后作为 `operation.intent` 交给观察器。evlog 和 span 会将它记录为 `mcp.tool.intent`。工具自行声明了 `context`，或输入模式为联合类型或 `$ref` 时，会跳过该工具并发出警告。`mcp: { model: true }` 以相同方式添加可选的 `llm_model` 参数（反馈工具会获取 `llm_model`，但不会获取 `context`），可通过 `operation.model`（`{ name, source }`）读取。即使不开启此选项，也会优先读取 Codex 在 `_meta` 中发送的模型（包括 `send-feedback` 调用）。evlog 和 span 记录为 `mcp.client.model`，PostHog 记录为 `$mcp_llm_model`。`@nuxtjs/mcp-toolkit/posthog` 中的 `posthog(client)` 通过应用的 `posthog-node` 6 客户端，将 `$mcp_tool_call`、`$exception`、`$mcp_feedback`、`$mcp_tools_list`、`$mcp_resource_read` 和 `$mcp_initialize` 发送到 PostHog MCP Analytics。请将它添加到 `server/mcp/index.ts` 中的 `observers`。只有设置 `payloads: true` 才会发送脱敏后的参数和结果。在无服务器环境中使用 `flush: true`。`$session_id` 是已识别客户端在工具调用的 `_meta` 中指定的对话 ID 的哈希值（Claude 使用 `com.anthropic/session`，ChatGPT 使用 `openai/session`，Codex 使用 `sessionId`，VS Code 使用 `vscode.conversationId`，Cursor 使用 `gen_ai.conversation.id`，OpenCode 使用 `ai.opencode/sessionID`，忽略全零 UUID）。如果没有对话 ID，则使用旧版传输会话（`session: true`，或 `posthog()` 在 2025 年版 `initialize` 时颁发的无状态 base64url `Mcp-Session-Id` 令牌，用于在副本间传递会话 ID、客户端信息和协议版本）。如果两者都没有，则为每个请求生成一个 ID。`$mcp_session_source` 会记录 `client_metadata`、`transport` 或 `generated`。当端点能确认令牌的 `sub` 对应用户 ID（使用 `accounts()`、`betterAuth()`、`clerk()`、`workos()` 或 `oauth: { subjectIsUserId: true }` 时），每个操作都会携带 `caller: { id, type: 'user' }`。服务令牌、API 密钥、`accounts()` 应用令牌，以及 `sub` 为 `client_id` 或 `azp` 的令牌会得到 `type: 'service'`。形似电子邮件地址的主体绝不会被使用。evlog 将用户记录为 `userId`（`evlog/better-auth` 和 evlog 的 PostHog 输出端读取的字段），将服务记录为 `mcp.caller`，不再记录 `mcp.auth.subject`。PostHog 使用用户 ID 作为唯一标识，不发送 `$set`，服务和其他调用方保持匿名。`identify` 会替换这一默认行为。`@nuxtjs/mcp-toolkit/clerk` 中的 `clerkAnalytics()` 使用 `CLERK_SECRET_KEY`（或 `secretKey`）向 Clerk 的 MCP 分析功能发送 `tool_call`、`resource_read`、`prompt_get`、`client_initialized`、`list_request` 和 `auth_failure` 事件。同时结束的请求会合并成一批，在没有正在处理的请求、达到 100 个事件或等待一秒时发送，并通过 `event.waitUntil` 保持运行。通过 `clerk()` 适配器验证的调用方会携带 Clerk 用户、OAuth 客户端、令牌和组织 ID（`identity: false` 可以去掉它们）。反馈报告保存在 Clerk 实例中（`feedback: false` 可停用，`praise` 会被跳过，`feedback({ send: clerkFeedback() })` 只保存反馈而不发送分析数据，同一份报告不会被保存两次）。绝不会发送参数、结果、URI 或错误消息。Clerk 返回 `403` 表示该实例未开启 MCP 分析，观察器会警告一次并暂停。每次操作的 `traceId`（span 所在的链路，否则为客户端的 `_meta.traceparent`）会记录为 evlog 的 `traceId`、PostHog 的 `$trace_id` 和反馈报告的 `traceId`，方便用一个 ID 在所有目标中找到同一次调用。参阅[可观测性](https://mcp-toolkit.nuxt.dev/1.x/observability/overview)。

## 替换已移除的钩子

| 已移除的钩子 | 替代方案 |
| --- | --- |
| `mcp:definitions:paths` | 有序根目录和 Nuxt 层叠加 |
| `mcp:config:resolved` | 显式端点配置和当前请求的授权 |
| `mcp:server:created` | 组合定义和安装引擎扩展插件 |

新运行时中没有可供修改的 SDK 服务器。请将协议行为留在共享引擎内，将应用业务逻辑放在服务中。参阅[可观测性](https://mcp-toolkit.nuxt.dev/1.x/observability/overview)、[自定义根目录](https://mcp-toolkit.nuxt.dev/1.x/servers/directories-layers)和[端点组合](https://mcp-toolkit.nuxt.dev/1.x/servers/composition)。
