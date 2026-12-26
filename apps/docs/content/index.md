---
title: Nuxt MCP Toolkit
description: 在基于 Nitro 2 和 3 的 Nuxt 中添加类型安全的模型上下文协议（MCP）服务器。借助 OAuth 2.1 向任意 MCP 客户端提供工具、资源和提示词。
seo:
  title: 在 Nuxt 中构建类型安全的 MCP 服务器
  description: 在基于 Nitro 2 和 3 的 Nuxt 中添加类型安全的模型上下文协议（MCP）服务器。借助 OAuth 2.1 向任意 MCP 客户端提供工具、资源和提示词。
---

::landing-hero
---
badge:
  label: 1.0 Beta · Nitro 2 & 3 · h3-mcp
  to: /1.x/getting-started/migration
command: npx skills add https://mcp-toolkit.nuxt.dev
installCommand: pnpm add @nuxtjs/mcp-toolkit@beta
linkLabel: 开始使用
linkTo: /1.x/getting-started/installation
secondary:
  label: 从 0.x 迁移
  to: /1.x/getting-started/migration
---
#title
让任何 AI 都能使用您的 Nuxt 应用

#description
在基于 Nitro 2 和 3 的 Nuxt 中构建类型安全的 MCP 服务器。将工具、资源和提示词放入 `server/mcp`，即可连接任意 MCP 客户端。
::

::landing-code
#title
使用 TypeScript 定义工具、资源和提示词

#description
在 `server/mcp` 下创建文件。模块会自动发现各项定义，验证输入和输出，并通过 HTTP 提供服务。

#tools
```ts
// server/mcp/tools/calculate-total.ts
import { z } from 'zod'
import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpTool({
  description: 'Add a list of numbers',
  annotations: { readOnlyHint: true, openWorldHint: false },
  inputSchema: z.object({
    values: z.array(z.number()).min(1).describe('Numbers to sum'),
  }),
  outputSchema: z.object({ total: z.number() }),
  handler: ({ values }) => ({
    total: values.reduce((sum, value) => sum + value, 0),
  }),
})
```

#resources
```ts
// server/mcp/resources/guide.ts
import { z } from 'zod'
import { defineMcpResource } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpResource({
  uriTemplate: 'docs://guides/{slug}',
  description: 'Read an application guide',
  mimeType: 'text/markdown',
  handler: async (_uri, variables) => {
    const { slug } = z.object({ slug: z.string().min(1) }).parse(variables)
    return await readGuide(slug)
  },
})
```

#prompts
```ts
// server/mcp/prompts/weekly-digest.ts
import { z } from 'zod'
import { defineMcpPrompt } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpPrompt({
  scopes: ['admin:analytics'],
  description: 'Generate a weekly activity digest',
  inputSchema: z.object({
    sinceDays: z.coerce.number().int().min(1).max(60).default(7),
  }),
  handler: ({ sinceDays }) =>
    `Summarize feedback and traffic for the last ${sinceDays} days.`,
})
```

#servers
```ts
// server/mcp-admin/index.ts
import { defineMcpServer } from '@nuxtjs/mcp-toolkit/server'
import { betterAuth } from '@nuxtjs/mcp-toolkit/oauth/better-auth'

export default defineMcpServer({
  name: 'admin',
  description: 'Team-only MCP server for analytics and feedback.',
  oauth: betterAuth(),
  authorize: ({ sub }) => isMcpAdmin(sub),
})
```
::

::landing-features
#title
功能一应俱全

#description
一个 Nuxt 模块集成基于文件的发现机制、模式验证、身份验证、测试和开发工具。

#features
:landing-feature-item{description="将文件放入 server/mcp 下的 tools、resources 或 prompts 目录。模块会自动关联路由、名称和模式。" icon="i-lucide-folder-search" title="基于文件的自动发现" to="/1.x/servers/directories-layers"}

:landing-feature-item{description="使用 Zod、Valibot 或 ArkType 验证输入和输出，返回普通对象，同时保留完整的 TypeScript 类型推断。" icon="i-lucide-braces" title="类型安全的模式" to="/1.x/core/tools/input-schemas"}

:landing-feature-item{description="使用 Better Auth、Clerk、Okta、WorkOS 或服务令牌保护私有端点，并按作用域限制工具的访问权限。" icon="i-lucide-shield-check" title="OAuth 2.1 和作用域" to="/1.x/authentication/providers"}

:landing-feature-item{description="在同一 Nuxt 应用中运行公共端点 /mcp 和私有端点 /mcp/admin，分别设置目录和身份验证。" icon="i-lucide-layers" title="多个相互隔离的服务器" to="/1.x/servers/composition"}

:landing-feature-item{description="为 Nitro 2 和 Nitro 3 提供符合 Web 标准的运行时，不依赖 Node 内置模块。可部署到 Vercel、Node、Cloudflare Workers、Deno 或 Bun。" icon="i-lucide-cloud" title="部署到任何支持 Nitro 的环境" to="/1.x/advanced/protocol/runtimes"}

:landing-feature-item{description="添加 InstallButton 或深层链接，让用户一键将 MCP 服务器连接到 Cursor 或 VS Code。" icon="i-lucide-download" title="一键安装到客户端" to="/1.x/getting-started/connection"}

:landing-feature-item{description="无需离开应用，直接在 Nuxt DevTools 中列出工具、传入参数运行工具并检查响应。" icon="i-lucide-terminal" title="内置 DevTools 检查器" to="/1.x/getting-started/inspector"}

:landing-feature-item{description="在持续集成中使用 Vitest，通过内存将真实的 MCP 客户端连接到处理程序，无需额外的服务器或隧道。" icon="i-lucide-flask-conical" title="像测试路由一样测试工具" to="/1.x/advanced/tooling/testing"}

:landing-feature-item{description="在工具调用期间，直接在用户的 AI 客户端中请求确认、补充缺失字段或登录。" icon="i-lucide-message-square-plus" title="交互式用户输入" to="/1.x/core/tools/elicitation"}

:landing-feature-item{description="在耗时的工具获取数据或运行作业时，将每一步的进度以流式方式传回客户端。" icon="i-lucide-activity" title="实时更新进度" to="/1.x/core/tools/progress-cancellation"}

:landing-feature-item{description="直接在各工具的处理程序中访问当前登录用户、请求头和 Nitro 缓存函数。" icon="i-lucide-zap" title="请求上下文与缓存" to="/1.x/advanced/runtime/request-context"}

:landing-feature-item{description="在多个 Nuxt 层之间共享 MCP 定义，并安装智能体技能，让编程智能体协助您编写工具。" icon="i-lucide-sparkles" title="Nuxt 层与智能体技能" to="/1.x/getting-started/agent-skills"}
::

::landing-bento
#title
身份验证、请求用户输入、测试和部署

#description
隔离公共服务器和私有服务器，在调用期间请求用户输入，使用 Vitest 运行契约测试，并部署到任何支持 Nitro 的环境。
::

::landing-observability
---
linkLabel: 阅读可观测性文档
to: /1.x/observability/overview
---
#title
了解每个智能体执行了哪些操作，以及失败的原因

#description
每次请求、身份验证决策和工具调用都会上报结果及耗时。部署到 Vercel 后，无需配置即可在 MCP 可观测性面板中查看调用。在其他环境中，可使用 OpenTelemetry 在 Sentry、Datadog 或任意 OTLP 后端追踪调用，也可将每个请求记录为一个 evlog 宽事件。

#event
```json
{
  "level": "error",
  "path": "/mcp",
  "order": { "id": "o_42" },
  "mcp": {
    "method": { "name": "tools/call" },
    "client": { "name": "claude-code", "version": "2.1.0" },
    "operation": { "kind": "tool", "outcome": "error", "duration_ms": 37 }
  },
  "gen_ai": {
    "tool": { "name": "refund", "call": { "arguments": "{\"orderId\":\"o_42\"}" } }
  },
  "jsonrpc": { "request": { "id": "7" } },
  "error": { "message": "Refund window closed", "why": "Order older than 30 days" }
}
```
::

::landing-dev-tools
---
darkImage: /mcp-devtools-dark.png
imageAlt: Nuxt DevTools 中的 MCP Inspector 标签页
lightImage: /mcp-devtools-light.png
linkLabel: 阅读 Inspector 文档
to: /1.x/getting-started/inspector
---
#title
内置 DevTools 检查器

#description
直接在 Nuxt DevTools 中浏览已发现的模式，通过自动生成的表单运行工具并检查响应。
::

::landing-cta
---
installCommand: pnpm add @nuxtjs/mcp-toolkit@beta
links:
  - label: 开始使用
    to: /1.x/getting-started/installation
    icon: i-lucide-arrow-right
    trailing: true
    color: primary
  - label: 从 0.x 迁移
    to: /1.x/getting-started/migration
    icon: i-lucide-git-branch
    color: neutral
    variant: outline
---
#title
开始使用 Nuxt MCP Toolkit

#description
安装 1.0 测试版，将 Nuxt 应用连接到任意 MCP 客户端。
::
