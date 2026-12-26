# 提示词 — 1.0

## 创建不带参数的提示词

```ts [server/mcp/prompts/plan-change.ts]
import { defineMcpPrompt } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpPrompt({
  description: 'Plan a careful project change',
  handler: () => 'Inspect the project, identify the affected behavior, then propose and verify the smallest useful change.',
})
```

无需空模式或导入模式库。需要已验证的请求上下文时，处理程序可以通过第一个参数接收当前 MCP 事件。

## 使用 Markdown 创建静态提示词

当提示词既不需要参数也没有服务器逻辑时，请直接将其写为 `server/mcp/prompts/<name>.md`，无需使用 TypeScript 文件：

```md [server/mcp/prompts/design-system.md]
---
name: design_system
description: Style UI with the design system
---

Read https://example.com/design.md before you build any UI.
```

可选的 YAML frontmatter 只接受非空字符串类型的 `name`、`title` 和 `description` 字段。名称和标题与 `.ts` 提示词一样默认取自文件名。frontmatter 后的正文会在构建时读取并打包进服务器，原样作为一条 `user` 消息返回。无效的 frontmatter、未知的键、空正文或重复的提示词名称都会导致构建失败并报 `mcp.INVALID_PROMPT`。需要参数、多条消息、作用域或请求上下文时，请使用 `.ts` 提示词。

## 验证提示词参数

```ts [server/mcp/prompts/review-code.ts]
import { z } from 'zod'
import { defineMcpPrompt } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpPrompt({
  description: 'Review code for correctness and maintainability',
  inputSchema: z.object({
    code: z.string().min(1).describe('Code to review'),
    focus: z.enum(['correctness', 'performance', 'security']).default('correctness'),
  }),
  handler: ({ code, focus }) => `Review this code for ${focus}:\n\n${code}`,
})
```

请使用完整的模式，不要直接使用原始 Zod 结构。默认值会在回调执行前应用。MCP 会以字符串形式发送提示词参数，`inputSchema` 会在验证前转换基本类型字段（`number`、`integer`、`boolean`、`null`）的字符串值，因此可以直接使用 `z.number()` 和 `z.boolean()`。

## 为提示词命名

除非显式设置，否则名称和标题来自文件名，分组由子目录推断。同一端点内公布的名称重复会导致验证失败。

字符串表示一条用户消息。若要提供助手回复或多条消息组成的对话，请显式返回消息。旧的 `role` 属性已移除。参阅[参数和消息结果](https://mcp-toolkit.nuxt.dev/1.x/core/prompts/define-prompts)。

## 选择一种参数约定

| 约定 | 用途 |
| --- | --- |
| `inputSchema: z.object(...)` | 解析参数并推断类型 |
| `arguments: [...]` | 公布支持补全回调的参数 |
| 两者都不指定 | 不带参数的提示词 |

有参数时，处理程序接收 `(args, event)`，否则接收 `event`。使用显式参数列表时，处理程序会收到 `Record<string, string>`。请在回调中验证这些值。

## 补全参数

```ts [server/mcp/prompts/language-guide.ts]
import { z } from 'zod'
import { defineMcpPrompt } from '@nuxtjs/mcp-toolkit/server'

const input = z.object({ language: z.enum(['typescript', 'javascript']) })

export default defineMcpPrompt({
  description: 'Explain conventions for a language',
  arguments: [{
    name: 'language',
    required: true,
    complete: ({ argument }) => ({
      values: ['typescript', 'javascript'].filter(value => value.startsWith(argument.value)),
    }),
  }],
  handler: (args) => {
    const { language } = input.parse(args)
    return `Explain the project conventions for ${language}.`
  },
})
```

补全接口用于提供建议，客户端仍可以发送其他值，因此处理程序需要验证最终参数。补全回调接收当前参数、之前已解析的参数和请求事件。补全与展开提示词都需要通过必要的作用域检查。

## 返回多条消息

```ts [server/mcp/prompts/review-conversation.ts]
import { z } from 'zod'
import { defineMcpPrompt } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpPrompt({
  description: 'Prepare a focused code review conversation',
  inputSchema: z.object({ code: z.string() }),
  handler: ({ code }) => ({
    description: 'A correctness review',
    messages: [
      { role: 'assistant', content: { type: 'text', text: 'I will review correctness and explain concrete issues.' } },
      { role: 'user', content: { type: 'text', text: code } },
    ],
  }),
})
```

MCP 提示词消息使用用户和助手两种角色。请将可复用的指令放在消息文本中，提示词定义没有为系统角色提供快捷方式。可通过协议支持的内容结构嵌入资源。

提示词没有工具那样的 `isError` 结果。展开失败时，请抛出适合公开的错误，并将私有诊断信息保存在服务器日志中。
