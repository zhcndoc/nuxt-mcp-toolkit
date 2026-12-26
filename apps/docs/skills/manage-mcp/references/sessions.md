# 应用状态 — 1.0

## 分离应用状态和传输层

新版协议没有会话标识符。身份验证和能力属于当前请求，因此用户偏好、草稿或工作流都需要应用层独立的标识与存储模型。

测试版移除了 `mcp.sessions`、`useMcpSession` 和 `invalidateMcpSession`。请使用以已验证的用户和租户身份为键的应用存储，或将显式的不透明句柄作为工具参数传入。每次读取和修改时都应重新授权。

## 为已验证的用户保存偏好设置

此示例使用 Nitro 2 存储，需要端点配置 OAuth 并要求 `preferences:write`：

```ts [server/mcp/tools/save-preferences.ts]
import { useStorage } from 'nitropack/runtime'
import { z } from 'zod'
import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'

const preferences = z.object({ theme: z.enum(['light', 'dark']) })

export default defineMcpTool({
  description: 'Save display preferences for the verified user',
  scopes: ['preferences:write'],
  annotations: { destructiveHint: false, idempotentHint: true, openWorldHint: false },
  inputSchema: preferences,
  outputSchema: preferences,
  handler: async (values, event) => {
    const userId = event.context.oauth?.sub
    if (!userId) throw new Error('A verified user is required.')
    await useStorage('mcp').setItem(`preferences:${encodeURIComponent(userId)}`, values)
    return values
  },
})
```

为生产环境配置持久化或共享的存储挂载点：

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  modules: ['@nuxtjs/mcp-toolkit'],
  nitro: {
    storage: { mcp: { driver: 'redis', url: process.env.REDIS_URL } },
  },
})
```

存储配置用于补充 OAuth 设置，不能验证用户身份。在多租户应用中，请同时将已验证的租户纳入键中。请根据应用数据的特点选择存储、保留策略和并发控制方式。

## 传递带签名的续执行状态

```ts [server/utils/continuation-state.ts]
import { defineRequestState } from '@nuxtjs/mcp-toolkit/server'
import { z } from 'zod'

const key = process.env.MCP_STATE_SECRET
if (!key) throw new Error('MCP_STATE_SECRET is required.')

export const continuation = defineRequestState<{ draftId: string }>({
  key,
  ttlMs: 300_000,
  bind: (event) => {
    const { sub } = z.object({ sub: z.string().min(1) }).parse(event.context.oauth)
    return sub
  },
})
```

在新版协议中返回需要输入的结果时使用 `continuation.seal(payload, event)`，在信任客户端回传的状态前使用 `continuation.open(event)`。密钥至少需要 32 个 UTF-8 字节，并由所有能恢复该流程的实例共享。

绑定函数收到的是通用 H3 事件，因此它会验证读取到的身份值。签名状态可读、有有效期，也不会自动限制为仅使用一次。切勿在其中保存密钥。绑定时必须要求真实且通过验证的主体。如果需要防止重放，请使用服务器端记录。每轮交互仍会执行授权。

完整的请求和重试示例见[请求用户输入](https://mcp-toolkit.nuxt.dev/1.x/core/tools/elicitation)。

## 按需启用旧版协议会话

`mcp.session: true` 启用共享引擎的旧版会话处理。`session: { maxSessions: 1000 }` 用于限制会话数量，`session: true` 也会应用相同的 1000 个会话上限。会话不会过期，被遗弃的会话会一直占用名额，直到客户端发送 `DELETE` 或服务器重启。因此，请仅在启用了身份验证后使用会话。此设置不会创建持久化用户存储，也不会将新版请求变成基于会话的请求。未启用会话时，旧版的 `notifications/cancelled` 消息会被确认并忽略，包含该消息的批处理会被拒绝，返回 HTTP 400。响应流关闭时请求仍然会取消。

请测试目标旧版客户端和部署架构。无论传输层会话是否存在，都应独立管理应用状态。
