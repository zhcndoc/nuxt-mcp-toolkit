# 端点 — 1.0

目录

- 使用默认服务器
- 添加具名服务器
- 覆盖继承的选项
- 导出 Nuxt 处理程序
- 在配置中选择路由
- 显式启用安装链接
- 导出可复用的定义
- 组合端点
- 在当前事件中保存身份
- 通知提供服务的端点
- 自动发现与运行时身份验证
- 在服务器目录中配置服务器

## 使用默认服务器

未提供 `servers` 选项时，模块会根据顶层选项创建一台服务器。它默认扫描 `server/mcp` 并挂载 `/mcp`，除非您覆盖了 `dir` 或 `route`。

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  modules: ['@nuxtjs/mcp-toolkit'],
  mcp: { name: 'Example MCP', websiteUrl: 'https://example.com/docs/mcp' },
})
```

浏览器打开端点时（带有 `Accept: text/html` 且没有 `text/event-stream` 的 `GET`/`HEAD` 请求），会收到重定向到 `browserRedirect` 的 `302` 响应，默认目标与 0.x 一样是 `/`。可在 `nuxt.config.ts` 或 `defineMcpServer()` 中将其设置为站内路径或 `http(s)` URL，设为 `false` 则改为返回 `406`。MCP 客户端及 `<route>/server-card`、`/deeplink`、`/badge.svg` 和 OAuth 路由不会被重定向。

## 添加具名服务器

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

`default` 键使用顶层路由，目录默认为 `mcp`。其他键的路由和目录默认为 `<route>/<key>` 和 `mcp-<key>`。如果采用其他布局更清晰，可以显式设置 `route` 和 `dir`。

指定了 `servers` 后，只会创建已配置的条目。仅包含 `admin` 的配置不会再额外创建公共 `/mcp` 服务器。

## 覆盖继承的选项

各条目会继承顶层的服务器选项。请将共享的标识字段留在顶层，在目标端点上配置身份验证。不要设置顶层 `auth` 后再用 `oauth` 覆盖某个具名端点，否则该端点会同时继承两者，配置将被拒绝。如果验证机制不同，请按服务器分别配置。

服务器会在所有 Nuxt 层中扫描每个已配置的根目录。对于相对路径相同的文件，应用自身的文件优先于扩展层中的文件。参阅[目录归属](https://mcp-toolkit.nuxt.dev/1.x/servers/directories-layers)。

旧的 `server/mcp/index.ts` 和 `server/mcp/handlers/*/index.ts` 端点约定已移除。参阅[迁移](https://mcp-toolkit.nuxt.dev/1.x/getting-started/migration#endpoints-handlers-become-servers)。

## 导出 Nuxt 处理程序

```ts [server/routes/private-mcp.ts]
import { z } from 'zod'
import { createMcpHandler, defineMcpTool } from '@nuxtjs/mcp-toolkit/server'

const greet = defineMcpTool({
  name: 'greet',
  inputSchema: z.object({ name: z.string() }),
  outputSchema: z.object({ greeting: z.string() }),
  handler: ({ name }) => ({ greeting: `Hello ${name}!` }),
})

export default createMcpHandler({
  name: 'private-tools',
  auth: { tokens: [process.env.MCP_PRIVATE_TOKEN!] },
  tools: [greet],
})
```

这会挂载 `/private-mcp`。请使用不带 `.get` 或 `.post` 后缀的路由，以便 MCP 引擎接收所有支持的 HTTP 方法。避免在同一路径上挂载已配置的服务器。

Nuxt 辅助函数会将当前请求和中间件上下文带入 H3 v2，并转发流式响应的断开信号。将独立运行时的处理程序直接导入 Nitro 2 的 Nuxt 路由会跳过这项集成。

## 在配置中选择路由

使用文件发现时，请在服务器上显式指定路由：

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  modules: ['@nuxtjs/mcp-toolkit'],
  mcp: {
    servers: {
      default: { dir: 'mcp', route: '/api/mcp' },
      reports: { dir: 'mcp-reports', route: '/integrations/reports' },
    },
  },
})
```

路由名称不会授予访问权限。请单独配置身份验证，并对私有操作使用经过验证的作用域。

## 显式启用安装链接

启用 `mcp: { install: true }` 后，模块会挂载 `<route>/deeplink` 和 `<route>/badge.svg`，应用于 `mcp.servers` 中除设置了 `discovery: false` 以外的所有服务器。服务器自身的 `install` 会覆盖这两项设置。0.x 始终会挂载这些路由，因此迁移后的应用需要设置 `install: true` 来启用安装按钮和徽章。手动组合的路由不会自动获得这些路由。请使用 `@nuxtjs/mcp-toolkit/install` 中的 `mcpInstallLink` 和 `mcpInstallBadge` 构建链接，或为其发布客户端配置。

`mcp: { discovery: true }` 会将 `mcp.servers` 中的每台服务器发布到 `<route>/server-card`，并在 `/.well-known/ai-catalog.json` 中列出。如果已安装 `nuxt-agent-discovery`，还会通过 `agent-discovery:extend` 自动添加这些链接。对于不应公开 URL 的服务器，请设置 `discovery: false`。除非服务器自行指定，否则这也会将它从 `/llms.txt`（`llms`）和安装路由（`install`）中排除。卡片包含服务器的身份信息和 URL，不含工具。

参阅[共享定义](https://mcp-toolkit.nuxt.dev/1.x/servers/composition)、[OAuth 元数据](https://mcp-toolkit.nuxt.dev/1.x/authentication/oauth)和[连接选项](https://mcp-toolkit.nuxt.dev/1.x/getting-started/connection)。

## 导出可复用的定义

```ts [server/shared-mcp/greet.ts]
import { z } from 'zod'
import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpTool({
  name: 'greet',
  description: 'Greet someone by name',
  annotations: { readOnlyHint: true, openWorldHint: false },
  inputSchema: z.object({ name: z.string().min(1) }),
  outputSchema: z.object({ greeting: z.string() }),
  handler: ({ name }) => ({ greeting: `Hello ${name}!` }),
})
```

## 组合端点

```ts [server/routes/shared-mcp.ts]
import { createMcpHandler } from '@nuxtjs/mcp-toolkit/server'
import greet from '../shared-mcp/greet'

const tools = [greet]

export default createMcpHandler({
  name: 'shared-tools',
  auth: { tokens: [process.env.MCP_SHARED_TOKEN!] },
  tools,
})
```

如果不希望自动注册，请将手动共享的定义放在自动发现的根目录之外。请显式命名，因为手动组合不会根据文件名推断名称。

集合可以是只读的。需要注入应用服务时可以使用工厂函数，普通的复用场景下直接导出定义即可。

## 在当前事件中保存身份

共享定义会收到当前请求的上下文和提供服务的端点的通知器。切勿在构造共享定义时捕获调用方身份或令牌。请在每次调用时解析身份，并将应用查询范围限制到相应用户或租户。

不要把共享目录清单或工具允许列表当成授权。请明确配置端点凭据、所需作用域和应用所有权检查。服务缓存键应包含所有用于选择数据的参数，私有结果还需包含已验证的身份。

## 通知提供服务的端点

通知默认关闭，以免从不推送变更的服务器保持空闲的 `subscriptions/listen` 流。请在服务器上设置 `notifications: true`，启用 `event.context.mcp.notifier` 和 `handler.notify`。在定义内部，使用 `event.context.mcp.notifier` 通知目录清单或资源变更。在回调外部，使用生成端点的 `notify`。引擎的 `event.context.mcp.notify` 仍然是作用域限定在当前请求内的可调用函数。

参阅[目录清单通知](https://mcp-toolkit.nuxt.dev/1.x/advanced/runtime/notifications)和[目录归属](https://mcp-toolkit.nuxt.dev/1.x/servers/directories-layers)。

## 自动发现与运行时身份验证

端点的 `auth` 接受仅在服务器端使用的文件路径。路径相对于项目根目录解析，也支持 Nuxt 别名和绝对路径。该文件默认导出来自 `@nuxtjs/mcp-toolkit/server` 的 `defineMcpAuth({ schemes: ['bearer'], validate })` 选项。每次请求时，`validate` 接收引擎凭据和 MCP 事件。请在回调中使用 `nuxt/server` 提供的 `useRuntimeConfig()` 获取 Nuxt 密钥。将定义保留在配置的 `dir` 下，无需手动导入工具或使用路由中间件。静态令牌选项属于构建时数据。身份验证模块报错时会拒绝请求，并且 `auth` 不能与 `oauth` 同时使用。

## 在服务器目录中配置服务器

建议使用 `server/mcp/index.ts` 或 `server/mcp-admin/index.ts` 来保存元数据、指令和运行时身份验证回调，默认导出来自 `@nuxtjs/mcp-toolkit/server` 的 `defineMcpServer()`。请在 `mcp.servers` 中只保留路由和目录选择。索引文件会覆盖模块默认值。跨层查找时，使用已配置的根目录中第一个包含索引的目录。不要将索引文件中的身份验证与模块身份验证或 OAuth 混用。仍应从端点自己的目录中发现工具、资源和提示词，不要重新引入手动导入定义的方式。
