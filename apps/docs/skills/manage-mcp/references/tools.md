# 工具示例 — 1.0 测试版

这些示例使用当前的共享运行时。在有助于处理数据时，请保留完整的输入和输出模式。无参数的工具则应省略 `inputSchema`。除非显式设置，否则名称和标题来自文件名。

目录

- 带类型的 BMI 计算器
- 不带参数的工具
- 缓存外部数据并返回带类型的输出
- 模式示例
- 结果与错误
- 智能体反馈

## 带类型的 BMI 计算器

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

`outputSchema` 推断回调的返回结构并验证结果。请直接返回符合模式的数据。工具包会将应用了默认值和转换后的解析值作为 `structuredContent` 发送，并附加紧凑的 JSON 文本作为后备。返回值不符合公布的输出模式会导致协议错误。对于 `z.array(item)` 等非对象模式，结果会包裹为 `{ result }` 后发送给 2025 年版客户端。若需所有客户端看到同样的结构，请使用对象模式。

## 不带参数的工具

```ts [server/mcp/tools/ping.ts]
import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpTool({
  description: 'Check connectivity',
  handler: () => 'pong',
})
```

不要添加空模式或未使用的 Zod 导入。无输入的处理程序在需要请求上下文时，会通过第一个参数接收 `event`。使用输入模式时，签名为 `(args, event)`。

## 缓存外部数据并返回带类型的输出

在 Node 上使用 Nuxt 4 / Nitro 2 时：

```ts [server/mcp/tools/get-product.ts]
import { defineCachedFunction } from 'nitropack/runtime'
import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { z } from 'zod'

const productSchema = z.object({
  id: z.string(),
  name: z.string(),
})

const getProduct = defineCachedFunction(async (id: string) => {
  const response = await fetch(
    `https://api.example.com/products/${encodeURIComponent(id)}`,
  )
  if (!response.ok) throw new Error('The product service is unavailable.')
  return productSchema.parse(await response.json())
}, {
  name: 'mcp-public-product',
  maxAge: 600,
  swr: false,
})

export default defineMcpTool({
  description: 'Get a public product',
  annotations: { readOnlyHint: true, openWorldHint: true },
  inputSchema: z.object({ id: z.string().min(1) }),
  outputSchema: productSchema,
  handler: ({ id }) => getProduct(id),
})
```

请替换示例中的上游 URL。默认缓存键根据函数参数的哈希值生成，因此各产品 ID 都有自己的条目。`maxAge` 的单位为秒，`swr: false` 会在缓存过期后等待新数据。请先解析上游数据再缓存。独立使用 Nitro 3 时，从 `nitro/cache` 导入 `defineCachedFunction`，并从 `nitro-mcp-toolkit` 导入工具辅助函数。

请缓存应用数据，避免缓存 JSON-RPC 响应。每次调用私有操作都要授权，并在缓存函数的参数中包含已验证的用户或租户身份。不要在共享闭包中捕获身份，也不要只在缓存函数内部执行访问检查。

测试版不接受旧的工具级 `cache: '10m'` 选项。关于存储、生命周期和客户端缓存的区别，请参阅[错误与缓存](https://mcp-toolkit.nuxt.dev/1.x/advanced/runtime/caching)。支持 Worker 生命周期必须使用宿主的事件或运行时。在 Nitro 2 中，工具包的 MCP 事件不是原生 H3 v1 缓存事件。

## 模式示例

```ts [server/mcp/tools/preview-search.ts]
import { z } from 'zod'
import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'

const input = z.object({
  query: z.string(),
  limit: z.number().int().positive().default(10),
})
const examples = [{ query: 'caching' }]

export default defineMcpTool({
  description: 'Preview search parameters',
  inputSchema: input.meta({ examples }),
  handler: args => args,
})
```

Zod 的 `.meta({ examples })` 会生成 JSON Schema 的 `examples` 注解。各客户端使用示例的方式有所不同。

MCP 的 `_meta` 是独立的扩展元数据字段。`_meta.inputExamples` 属于自定义约定，尚未成为标准 MCP 输入示例字段。当前测试版没有 0.x 中的顶层 `inputExamples` 辅助选项，请勿生成该选项。仅在客户端要求时使用上述自定义元数据约定。参阅[注解与元数据](https://mcp-toolkit.nuxt.dev/1.x/core/tools/annotations-metadata)。

## 结果与错误

未声明输出模式时，返回普通对象会发送 `structuredContent` 和紧凑的 JSON 文本，数组则只通过文本发送。若要在指定输出模式的同时返回完整的协议封装，请使用 `toolResult({ content, structuredContent })`。指定了输出模式但未使用该函数时，包含 `content` 或 `isError` 字段的对象仍会被视为模式数据。`imageResult` 和 `audioResult` 用于创建媒体块。

无论状态码为何，抛出的 H3 和 evlog 错误都会成为带有消息、状态码和数据的 `isError` 结果。其他抛出的错误会记录到日志，并返回 `mcp.TOOL_FAILED` 这一 evlog 错误（`The tool "<name>" failed on the server.`），仅在 `NODE_ENV=development` 时会发送原始消息。需要让模型读取的内容，请使用 evlog 的 `createError`（包含 `why` 和 `fix`）抛出。参数未通过输入验证时，会产生 `isError` 结果，处理程序不会运行。未知的工具和不符合已公布模式的输出会产生协议错误。请将私有诊断信息保存在应用日志中。

注解用于描述行为，不能授予权限。请使用带类型的 `group`、`tags` 和 `scopes` 属性，无需手动构建为其生成的 `_meta` 条目。对于私有的目录元数据，请使用独立进行身份验证的端点。

## 智能体反馈

```ts [nuxt.config.ts]
mcp: { feedback: { webhook: { url: { env: 'FEEDBACK_WEBHOOK_URL' } } } }
```

`feedback: true` 为每台服务器添加一个 `send-feedback` 工具，在其他工具的意外错误消息末尾附加指向它的提示，记录每份报告，并向 Nitro 的 `mcp:feedback` 钩子传入 `(report, event)`。内置目标包括 `webhook`（通过 POST 发送 JSON，URL 和请求头可使用字符串或 `{ env: 'NAME' }`，在请求时读取，省略 OAuth 用户和会话）和通过代码配置的 `@nuxtjs/mcp-toolkit/feedback` 中的 `send: sentry(Sentry)`。后者接收应用自己的 Sentry SDK（Sentry 按 SDK 版本区分客户端），并携带 `mcp.*` 标签调用 `captureFeedback`。工具包不会分组、去重或创建议题，请在钩子或下游工具中处理。对于单台服务器或 `createMcpHandler`，可传入 `feedback: true`（或传入 `feedback: false` 覆盖模块默认值），也可传入 `@nuxtjs/mcp-toolkit/feedback` 中的 `feedback()` 来指定选项和 `send` 函数。智能体填写 `kind` 和 `summary`（必填）、`toolName`（也接受 `tool_name`）、`impact`、`details`、`suggestion` 和 `task`。工具根据 `outputSchema` 以 `structuredContent` 的形式返回 `{ message }`，并带有 `idempotentHint: false` 注解。工具包会补充 ID、时间、服务器、客户端、OAuth 主体、会话、追踪 ID 和 `tool.exists`。自由文本会移除令牌、凭据值、电子邮件地址、电话号码、IP 地址、卡号和美国社会保障号码。循环保护机制限制每个实例每分钟最多接受 60 份报告（`limit`）。参阅[智能体反馈](https://mcp-toolkit.nuxt.dev/1.x/observability/feedback)。
