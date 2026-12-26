# 测试 — 1.0

## 优先测试协议约定

共享测试辅助函数位于 `@nuxtjs/mcp-toolkit/testing`。`createMcpTestClient` 在内存中将真实的 MCP SDK 客户端连接到处理程序，`textOf` 提取文本，`structuredOf<T>` 读取带类型的 `structuredContent`：

```ts [test/mcp.test.ts]
import { expect, it } from 'vitest'
import { z } from 'zod'
import { createMcpHandler, defineMcpTool } from '@nuxtjs/mcp-toolkit/server'
import { createMcpTestClient, structuredOf } from '@nuxtjs/mcp-toolkit/testing'

const handler = createMcpHandler({
  tools: [defineMcpTool({
    name: 'greet',
    inputSchema: z.object({ name: z.string() }),
    outputSchema: z.object({ greeting: z.string() }),
    handler: ({ name }) => ({ greeting: `Hello ${name}!` }),
  })],
})

const eras: ('modern' | 'legacy')[] = ['modern', 'legacy']
for (const era of eras) {
  it(`returns typed output for ${era} clients`, async () => {
    await using client = await createMcpTestClient(handler, { era })
    const result = await client.callTool({ name: 'greet', arguments: { name: 'Ada' } })
    expect(structuredOf<{ greeting: string }>(result)).toEqual({ greeting: 'Hello Ada!' })
  })
}
```

使用 `createMcpTestClient` 时，请将 `vitest` 和 `@modelcontextprotocol/client@^2` 安装为开发依赖项。通过 `pnpm exec vitest run` 运行测试。

辅助函数通过 `await using` 关闭连接。可用选项包括 `era`、`headers`、`url` 和客户端能力。需要兼容旧版时，请在新版模式之外也测试 `era: 'legacy'`。一个协商版本通过测试，无法保证另一个版本也能通过。

对单个 `defineMcpTool` 定义进行单元测试时，`invokeMcpTool(tool, args?, { era?, headers?, url?, context? })` 可以在内存中通过实际的 MCP 处理流程运行它，无需连接处理程序或安装 `@modelcontextprotocol/client`。

对于 MCP Events，请使用 `listMcpEvents`、`pollMcpEvent`、`streamMcpEvent`、`subscribeMcpEvent`、`unsubscribeMcpEvent`、`verifyMcpWebhookSignature` 和 `createMockWebhookReceiver`（或 `createMcpTestClient` 上的 `client.listEvents()`、`client.pollEvent()`、`client.streamEvent()`、`client.subscribeEvent()` 和 `client.unsubscribeEvent()`）。传入 `{ era: 'legacy' }` 即可测试 `2025-*` 版 Streamable HTTP 客户端。`auditMcpHandler` 还会审查 `events/list` 中缺少描述、未说明参数、投递方式为空以及筛选模式不严格（`loose-event-input-schema`）等问题。

## 审查目录质量

`auditMcpHandler(handler, options?)` 无需 `@modelcontextprotocol/client` 即可在内存中检查对外公布的目录清单。它会报告 `tools/list` 的 UTF-8 字节数和估算词元数，检查描述（`maxDescriptionLength`，默认 `300`）、行为 `annotations`、参数说明、根级 `type: "object"` 和未引用的 `$defs`/`definitions`，并验证提示词中的工具引用（可使用 `promptArguments`）。也可以选择执行 `inputSchema.examples` 和 `_meta.inputExamples`（`executeExamples: 'read-only' | true`）：

```ts [test/audit.test.ts]
import { expect, it } from 'vitest'
import { auditMcpHandler } from '@nuxtjs/mcp-toolkit/testing'

it('keeps the catalog lean and well-documented', async () => {
  const report = await auditMcpHandler(handler, {
    maxCatalogTokens: 4000,
    executeExamples: 'read-only',
    strict: true,
  })
  expect(report.issues).toEqual([])
  expect(report.ok).toBe(true)
})
```

## 测试 Nuxt 集成

构建一个实际使用该模块的 Nuxt 应用，测试自动发现、层、中间件、生成的导入、端点归属、OAuth 元数据、流式传输和断开连接时的行为。对 `fetch` 的内存测试不会覆盖运行环境原生的路由适配器。

使用真实的 HTTP 请求测试未经身份验证的请求被拒绝的情况、有效访问、受众或颁发者错误、过期令牌、缺少作用域以及并发用户隔离。提供商登录和客户端刷新流程也需要用实际的授权服务器和目标 MCP 客户端测试。

对于新版协议中需要补充输入的流程，请测试能力检查、用户接受和拒绝输入、恢复执行时的验证、状态篡改与过期，以及重新授权。为旧版客户端保留普通参数。

## 评估模型的工具选择

模型评估用来判断所选模型能否理解公布的工具并选对操作。请在确定性的协议测试通过之后再运行评估。

使用 `toAiSdkTools(handler, { era?, headers?, url? })` 将内存中的处理程序直接接入 Vercel AI SDK 的 `generateText` 和 Evalite，无需启动开发服务器或安装 `@ai-sdk/mcp`：

```ts [test/mcp.eval.ts]
import { generateText, stepCountIs } from 'ai'
import { evalite } from 'evalite'
import { toolCallAccuracy } from 'evalite/scorers'
import { toAiSdkTools } from '@nuxtjs/mcp-toolkit/testing'
import { handler } from './setup'

const model = process.env.EVAL_MODEL
if (!model) throw new Error('Set EVAL_MODEL to a model available through your configured provider.')

evalite('Greeting tool selection', {
  data: async () => [{
    input: 'Use the greeting tool to greet Ada.',
    expected: [{ toolName: 'greet', input: { name: 'Ada' } }],
  }],
  task: async (input) => {
    const tools = await toAiSdkTools(handler)
    const result = await generateText({
      model,
      prompt: input,
      tools,
      stopWhen: stepCountIs(3),
    })
    return result.steps.flatMap(step => step.toolCalls)
  },
  scorers: [({ output, expected }) => toolCallAccuracy({ actualCalls: output, expectedCalls: expected })],
})
```

安装 `evalite`、`vitest` 和 `ai`。通过 `pnpm exec evalite` 或 `pnpm exec evalite watch` 运行。如果评估的是正在运行的远程 HTTP 服务器，请改用 `@ai-sdk/mcp` 中的 `createMCPClient`，并在 `finally` 块中关闭客户端。切勿将具有破坏性的生产工具作为评估用例运行。

对于多步骤结果，需检查所有步骤，不能只看最终响应。请在评估项目中固定依赖项版本，升级时参阅 [AI SDK MCP 指南](https://ai-sdk.dev/docs/ai-sdk-core/mcp-tools)。

记录模型和提供商、客户端版本、测试输入、预期调用及失败示例。评估是契约测试的补充，无法证明协议合规性或与每个运行环境的兼容性。
