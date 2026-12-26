# OAuth — 1.0

目录

- 连接授权提供商
- 配置 JWT 验证
- 为定义要求作用域
- 按端点配置 OAuth
- 使用提供商连接器
- 支持企业托管授权
- 按需使用运行时验证器
- 验证部署后的流程

## 连接授权提供商

工具包充当 OAuth **资源服务器**。授权提供商负责登录、客户端注册、用户同意和访问令牌颁发。MCP 客户端通过端点的受保护资源元数据发现该提供商。参阅 [MCP 授权模型](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)。

配置提供商，为 MCP 资源 URL 颁发访问令牌。浏览器会话 Cookie 和为其他 API 颁发的令牌不能与这些令牌互换。

## 配置 JWT 验证

在服务器的 `index.ts` 中配置 OAuth，并通过 `NUXT_PUBLIC_SITE_URL` 设置站点的公共 URL。`oauth` 不是 `nuxt.config.ts` 的选项，模块会拒绝在该文件中使用它。

```ts [server/mcp/index.ts]
import { defineMcpServer } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpServer({
  oauth: { issuer: 'https://auth.example.com' },
})
```

`resource` 默认为公共源地址下的端点路由。源地址先取 `NUXT_PUBLIC_SITE_URL` 或 `NITRO_PUBLIC_SITE_URL`，其次为 Vercel 的生产域名（预览环境为分支 URL），最后在开发环境中使用 `http://localhost:$PORT`。它绝不会从 `Host` 请求头读取。缺少源地址时，服务器会报 `mcp.UNKNOWN_SITE_ORIGIN`。`resource`、`issuer` 或 `jwt.jwks` 中的路径会在同一源地址下解析。组合路由（`createMcpHandler`）必须传入 `resource`。

模块在 `/.well-known/oauth-protected-resource/mcp` 为此资源挂载 RFC 9728 元数据。身份验证失败时，会返回指向该元数据的 401 质询。

如果提供商的 `sub` 是应用的用户 ID，请设置 `subjectIsUserId: true`，让 evlog 和 PostHog 观察器将调用关联到该用户。`betterAuth()`、`clerk()`、`workos()` 和 `accounts()` 已自动设置该选项。`okta()` 改为设置 `userIdClaim: 'uid'`，因为 Okta 的 `sub` 是登录名。缺少此声明的令牌保持匿名。如果令牌的 `sub` 等于其 `client_id` 或 `azp`，则按服务统计。如果 `sub` 可能是电子邮件地址，请保持此选项关闭。验证会检查签名、颁发者、资源受众、过期时间以及主体是否非空。颁发者必须等于 `issuer`，受众默认为 `resource`。JWKS 来自颁发者的 RFC 8414 或 OpenID 元数据（其中的 `issuer` 必须匹配），除非通过 `jwt.jwks` 指定了地址。存在多个颁发者时必须设置 `jwt.jwks`。`authorizedParties` 允许列表增加了客户端检查，不能替代受众验证。`auth` 和 `oauth` 无法在同一台服务器上共存。

这些 URL 属于配置，并非凭据。提供商的密钥应保存在授权服务中。工具包不颁发访问令牌。

端点和应用均未使用 OAuth/JWT 辅助函数时，Nitro 生产构建会省略工具包中未使用的 `jose` 文件。`jose` 仍然是安装时的包依赖项，请区分部署包体积和安装体积。

## 为定义要求作用域

```ts [server/mcp/tools/whoami.ts]
import { z } from 'zod'
import { defineMcpTool } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpTool({
  description: 'Read the verified user identifier',
  scopes: ['profile:read'],
  annotations: { readOnlyHint: true, openWorldHint: false },
  outputSchema: z.object({ userId: z.string() }),
  handler: (event) => {
    const userId = event.context.oauth?.sub
    if (!userId) throw new Error('A verified user is required.')
    return { userId }
  },
})
```

端点在元数据和 401 质询中公布各定义的 `scopes` 的并集。`oauth` 上的 `extraScopes` 可向其中添加作用域，`oauth.scopes` 则会替换该列表。切勿公布 `offline_access`（MCP 规范规定服务器不应这样做）。请在授权服务器上列出它，例如放入 Better Auth 插件的 `scopes` 中，客户端会在那里请求它。`handler.oauth.scopes` 将每个公布或声明的作用域映射到需要它的定义名称，供同意页面使用。`handler.oauth.metadata` 是它所提供的受保护资源文档（`resource`、`authorization_servers`、`scopes_supported`）。请将这些值传给同一应用内的授权服务器（如 Better Auth），无需重新构建。定义上的 `scopes` 要求每次调用都具有列出的全部作用域。作用域声明来自已验证的 `scope` 或 `scp`。检查也适用于资源模板枚举以及资源和提示词的补全回调。

带有作用域的定义仍会出现在通过身份验证后看到的目录清单中。如果元数据敏感，请单独保护该端点。身份验证和授权针对当前请求执行，应用查询也必须检查所有权和租户边界。

## 在 OAuth 端点上提供公共定义

在 `oauth` 旁设置 `anonymous: true` 可以处理不带任何凭据的请求。它们可以列出所有定义，但只能调用设置了 `public: true` 的定义。`authorize` 不会对其运行，`event.context.oauth` 是 `undefined`。如果提供的令牌被拒绝或包含其他 `Authorization` 请求头，仍会返回 `401`。

```ts [server/mcp/index.ts]
export default defineMcpServer({ oauth: betterAuth(), anonymous: true })
```

```ts [server/mcp/tools/search-docs.ts]
export default defineMcpTool({ public: true, description: 'Search public docs', handler: () => search() })
```

- 在不带令牌或缺少所需作用域时调用私有工具，工具不会运行，而是返回带有 `_meta["mcp/www_authenticate"]`（`error="insufficient_scope"`、`resource_metadata`、`scope`）的 `isError` 结果。此结果与每个工具上的 `_meta.securitySchemes` 共同让 ChatGPT（OpenAI Apps SDK）提供登录选项。
- 私有资源、提示词或事件会返回 `401` 和质询（`-32001`、`mcp.SIGN_IN_REQUIRED`）。匿名请求的 `resources/list` 不包含私有模板的 `list` 条目。
- `public` 可用于 `defineMcpTool`、`defineMcpResource`、`defineMcpPrompt`、`defineMcpEvent` 和 `feedback()`。同时设置 `public` 和 `scopes`、设置 `public` 却未设置 `anonymous`、设置 `anonymous` 却未设置 `oauth` 都属于配置错误。
- 只有收到 HTTP `401` 才会发起登录的客户端（Claude、VS Code）在这个端点调用工具时收不到该响应。如需为它们提供私有工具，请使用未启用 `anonymous` 的独立端点。

## 按端点配置 OAuth

每台服务器通过自己的 `index.ts` 配置 OAuth。以下示例在 `mcp.servers` 中设置 `admin: { dir: 'mcp-admin' }`：

```ts [server/mcp-admin/index.ts]
import { defineMcpServer } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpServer({
  oauth: { issuer: 'https://auth.example.com' },
  authorize: ({ sub }) => isAdmin(sub),
})
```

管理资源有自己的元数据路径 `/.well-known/oauth-protected-resource/mcp/admin`。请针对这一确切资源配置提供商的资源指示符和令牌受众。

## 使用提供商连接器

连接器为 `defineMcpServer({ oauth })` 返回普通的 OAuth 选项。

```ts [server/mcp/index.ts]
import { defineMcpServer } from '@nuxtjs/mcp-toolkit/server'
import { betterAuth } from '@nuxtjs/mcp-toolkit/oauth/better-auth'

export default defineMcpServer({ oauth: betterAuth() })
```

如果 Better Auth 与服务器位于同一站点，无需提供选项。颁发者是站点源地址下的 `/api/auth`（Better Auth 的基础 URL，除非 JWT 插件设置了 `jwt.issuer`，此时请传入相同的 `issuer`），JWKS 位于 `/api/auth/jwks`。令牌必须是包含 `azp` 并绑定到资源的 `at+jwt`。在 Better Auth 端，由于 Nuxt 只将 `/api/auth/**` 路由到 Better Auth，请将 `oauthProviderAuthServerMetadata(auth)` 挂载到 `server/routes/.well-known/oauth-authorization-server/api/auth.get.ts`，并在 `mcp()` 插件的 `scopes` 中保留 `offline_access`。自定义列表会替换 Better Auth 的默认值，省略该项会导致客户端拿不到刷新令牌。开发期间，如果颁发者元数据缺失、指定了其他颁发者，或提供刷新令牌但没有 `offline_access`，服务器会警告一次。

```ts [server/mcp/index.ts]
import { defineMcpServer } from '@nuxtjs/mcp-toolkit/server'
import { clerk } from '@nuxtjs/mcp-toolkit/oauth/clerk'

export default defineMcpServer({ oauth: clerk() })
```

Clerk 读取 `CLERK_PUBLISHABLE_KEY` 或 `NUXT_PUBLIC_CLERK_PUBLISHABLE_KEY`。请配置绑定到资源的访问令牌，使 `aud` 与 MCP 资源一致。客户端 `azp` 允许列表无法替代这一要求。

```ts [server/mcp/index.ts]
import { defineMcpServer } from '@nuxtjs/mcp-toolkit/server'
import { okta } from '@nuxtjs/mcp-toolkit/oauth/okta'

export default defineMcpServer({ oauth: okta({ domain: 'acme.okta.com' }) })
```

Okta 使用自定义授权服务器。对于完整的自定义服务器 URL，请传入 `issuer` 而非 `domain`。组织授权服务器颁发的不透明令牌需要自定义资源验证器。

```ts [server/mcp/index.ts]
import { defineMcpServer } from '@nuxtjs/mcp-toolkit/server'
import { workos } from '@nuxtjs/mcp-toolkit/oauth/workos'

export default defineMcpServer({ oauth: workos({ issuer: 'https://acme.authkit.app' }) })
```

WorkOS 使用 Connect 访问令牌，并将 MCP 资源配置为资源指示符。可以通过 `WORKOS_AUTHKIT_ISSUER` 提供颁发者。AuthKit 会话令牌以及受众仅为环境客户端 ID 的令牌都会被拒绝。

```ts [server/mcp/index.ts]
import { defineMcpServer } from '@nuxtjs/mcp-toolkit/server'
import { accounts } from '@nuxtjs/mcp-toolkit/oauth/accounts'

export default defineMcpServer({
  oauth: accounts({ login: '/login', user: async (event) => (await getUserSession(event)).user }),
})
```

`accounts()` 让端点在 `<route>/oauth/*` 下充当自身的授权服务器，为每个客户端提供同意页面。它读取应用自己的会话。`user` 必须返回包含 `sub` 的对象，`login` 必须将用户送回 `redirect` 查询参数指定的路径。GitHub 或其他提供商的登录由应用自己的身份验证机制（`nuxt-auth-utils`、Better Auth）负责，`user` 从中读取用户。`consent: '/oauth/consent'` 将浏览器送到应用自己的页面，该页面从 `<route>/oauth/consent?request=<id>` 读取 `McpConsentRequest`，并通过普通表单 POST 提交其 `form`（各字段以及 `action=approve|deny`）。请确保该页面不能被框架嵌入。如果客户端的元数据文档声明了 `private_key_jwt`（如 Vercel Connect），就必须在每次令牌请求中发送已签名的 `client_assertion`。`app: ({ clientId, clientName }, event) => account | null` 为应用令牌（Vercel Connect 应用连接器）启用 `client_credentials` 授权。只有元数据文档在 `grant_types` 中列出了 `client_credentials` 的此类签名客户端才能调用它。`authorize` 会检查返回的身份（请将 `sub` 设为 `app:<client>` 这样的值），不会颁发刷新令牌。记住的同意只涵盖已批准的作用域，申请更多作用域时会再次显示页面。访问令牌只携带获准的作用域，`user` 返回的会话中的 `scope`/`scp` 声明会被丢弃。元数据文档和 `jwks_uri` 通过全局 `fetch` 获取。它会拒绝直接指定的受限地址，但无法拦截解析到私有地址的主机名。运行时允许时请传入 `fetch`（能解析并固定地址的客户端）。密钥从 Nuxt 的 `appSecret` 派生（`NUXT_APP_SECRET`，开发时自动生成）。单独使用 Nitro 时，请传入 `secret`（字符串或返回字符串的函数）或设置 `NITRO_MCP_OAUTH_SECRET`，长度至少为 32 个字符。端点不保存数据，因此要通过 `authorize` 撤销用户的访问权限。完整指南见[自有帐号](https://mcp-toolkit.nuxt.dev/1.x/authentication/accounts)。除非 `authorize` 返回该用户可以获得的作用域，否则每个已登录用户都能获得所有已声明的作用域。返回列表后，同意页面和每次调用都会应用此列表。

连接器负责配置验证和发现。仍需在提供商端设置用户登录和客户端注册，并使用目标 MCP 客户端进行测试。

## 在使用 OAuth 的同时接受 API 密钥

对于应用存储的密钥（按组织分配、可撤销、有速率限制），请在服务器的 `index.ts` 中将 `apiKeys: { header?: 'x-api-key', bearerPrefix?: 'sk_', verify(key, event) }` 添加到 OAuth 选项、适配器或 `accounts()`。`verify` 在每次请求时运行，并返回包含非空 `sub` 的声明（请添加前缀，例如 `key:<id>`），或返回 `null` 表示拒绝。声明会写入 `event.context.oauth`，因此 `authorize`、`scopes` 和处理程序以相同方式处理密钥和用户，无需为密钥另外添加端点。使用 `bearerPrefix` 时，`Authorization: Bearer sk_…` 会按密钥检查，不再按访问令牌处理。`serviceTokens` 仍用于具有固定声明的静态密钥。未使用 OAuth 时，普通 `auth.validate` 也可以返回同样的声明来代替 `true`，这些声明同样会写入 `event.context.oauth`，随后 `authorize` 对其进行检查。静态 `tokens` 和单独的 `true` 没有标识调用方，因此 `authorize` 会拒绝它们。`authorize` 需要 `oauth` 或 `auth`，否则会报 `mcp.AUTHORIZE_WITHOUT_AUTH`。

在运行定义前发生的拒绝（`401` 以及 `authorize` 返回的 `403`）会返回带稳定 `data.code` 的 JSON-RPC 错误和 `WWW-Authenticate` 质询。对于 `429` 等应用特有的拒绝响应，可以在 `verify`、`apiKeys.verify` 或 `authorize` 中抛出 `mcpRefusal({ status, code, message, fix?, retryAfter? })`。`retryAfter` 还会设置 `Retry-After`。`defineMcpServer` 上的 `onRefused(refusal, event)` 返回要替换的字段，例如翻译后的 `message`。状态码和质询会保留，因作用域不足而被拒绝的请求也会保留 `-32003` 错误。完整指南见[拒绝请求](https://mcp-toolkit.nuxt.dev/1.x/authentication/hardening#refusals)。

## 支持企业托管授权

[企业托管授权](https://modelcontextprotocol.io/extensions/auth/enterprise-managed-authorization)无需编写额外的工具包代码。客户端在授权服务器上使用 IdP 颁发的 ID-JAG 换取访问令牌，MCP 端点照常验证该令牌。

- 选择支持 ID-JAG 的授权服务器，例如 Okta 自定义授权服务器（`okta`）、启用了 Cross App Access 的 WorkOS（`workos`），或通过 `jwt` 使用其他提供商。Clerk 和 Better Auth 不接受 ID-JAG。
- 将 `issuer` 设置为授权服务器，切勿设置为企业 IdP。
- 保持 `aud` 与 MCP 资源的绑定。只有在 Okta 授权服务器使用其他标识符时才设置其 `audience`。

公布该扩展是可选的。在 h3-mcp 引擎上，`extensions.ts` 中的 `{ id: 'io.modelcontextprotocol/enterprise-managed-authorization', settings: () => ({}) }` 条目会将其列在 `server/discover` 的 `capabilities.extensions` 下。参阅[提供商](https://mcp-toolkit.nuxt.dev/1.x/authentication/providers#enterprise-managed-authorization)。

## 按需使用运行时验证器

对于不透明令牌和运行时回调，请在服务器的 `index.ts` 中使用 `oauth: { issuer, verify }`，或在手动组合的 Nuxt 路由中使用 `oauth: { resource, issuer, verify }`。验证器必须验证资源绑定，在需要作用域或身份时填充已验证的声明。请同时挂载返回的受保护资源元数据，手动组合路由时不会自动挂载。参阅[手动配置 OAuth 示例](https://mcp-toolkit.nuxt.dev/1.x/servers/composition#oauth-on-a-composed-route)。

## 验证部署后的流程

检查未经身份验证的请求被拒绝的情况以及元数据 URL，并测试有效令牌、受众或颁发者错误、令牌过期、缺少作用域和不同用户的情况。随后使用各目标客户端测试真实的提供商登录和刷新流程。本地 JWT 验证无法证明提供商登录正常或所有客户端均兼容。

参阅[身份验证示例](https://mcp-toolkit.nuxt.dev/1.x/authentication/overview)和[测试](https://mcp-toolkit.nuxt.dev/1.x/advanced/tooling/testing)。
