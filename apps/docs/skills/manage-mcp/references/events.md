# 事件（实验性）— 1.0

## 定义事件类型

`server/mcp/events/` 下的 `defineMcpEvent({ name, inputSchema, payloadSchema, authorize?, scopes?, public?, match?, payload?, check? })` 在两种引擎上均可为 `2026-07-28` 和 `2025-*` 版 Streamable HTTP 客户端提供 MCP Events 扩展（SEP-3415），支持轮询、推送（`events/stream`）和 Webhook 投递。

## SSE 推送投递（`events/stream`）

设置 `eventsOptions: { stream: true }`（或 `{ stream: { heartbeatMs?, minHeartbeatMs?, maxHeartbeatMs?, maxStreams?, principal? } }`）即可在轮询或 Webhook 投递之外提供 `events/stream` SSE 推送。客户端会收到 `notifications/events/active`、重放和实时的 `notifications/events/event`、定期发送的 `notifications/events/heartbeat`，以及在 `definition.terminate()` 时发送的 `notifications/events/terminated`。在 Vercel 上，已打开的流会在达到 `maxDuration` 之前以 `complete` 结果正常关闭。

## Webhook 投递

ChatGPT、通过 Vercel Connect 连接的 eve 以及 AI SDK 都使用 Webhook。如果端点注册了仅发送的事件（没有 `check()` 的定义）且未设置 `stream` 或 `webhook: false`，就会自动启用 Webhook 投递。设置 `eventsOptions: { webhook: true }` 可为支持轮询的事件也启用 Webhook，设置 `webhook: false` 可禁用 Webhook。在应用获悉事件发生的位置调用 `definition.emit({ eventId, data })`，在无服务器环境中将其包裹在 `event.waitUntil()` 内。`match(args, occurrence, subscriber)` 选择订阅方，`payload(occurrence, subscriber)` 在每次投递时重新检查权限，返回该订阅方可以读取的 `data`，或返回 `null` 跳过投递（`subscriber` 的结构为 `{ id, principal, name, arguments }`）。跳过投递时，观察器会收到 `outcome: 'skipped'`，游标会像完成投递一样移动。

## 重试

每次首次投递都会在调用 `fetch` 前先持久化一条待处理记录（收到 `2xx` 或永久性失败后清除），确保无服务器函数在请求中途终止时仍能重试。投递失败后，`handler.retryEvents()` 会在 15 分钟内进行重试（各次失败后分别等待 1、4 和 10 分钟），并返回 `{ retried, delivered, failed, expired }`。Webhook 订阅以原子方式限制每个主体（`maxSubscriptionsPerPrincipal`，默认 32）和端点（`maxSubscriptions`，默认 1024）的订阅数量。对外分发按主体公平轮转调度，总并发数上限为 6，每个主体最多并发 2 次，并对每个主体限制执行时间（`deliveryBudgetMsPerPrincipal`，默认 5000 毫秒，超出预算的投递延后重试并标记 `reason: 'budget_exceeded'`）。只要设置了 `eventsOptions.webhook` 或发现了 `events/` 下的定义，模块就会注册名为 `mcp:events-retry:<slug>`（例如 `mcp:events-retry:mcp`）的 Nitro 定时任务（`retryCron`，默认每分钟执行一次，设为 `false` 可自行调度）。在 Vercel（Nitro 2 不会将 `scheduledTasks` 转换为 Cron Jobs）或外部调度器上，请从服务器路由导出 `mcpEventsRetryHandler(mcp)`（默认使用适用于边缘环境的 `CRON_SECRET` 持有者令牌进行身份验证，也可自定义 `{ secret }` / `{ authorize }`），并将其添加到 `nitro.vercel.config.crons`。仅在本地开发或测试期间传入 `allowInsecureCallbacks: true`，允许 `http://` 和环回地址的回调 URL。

## 游标日志与自动轮询

设置 `eventsOptions: { storage: 'upstash', poll: true, webhook: true }`，即可自动将每次 `emit()` 记录到各事件独立的游标日志中并提供 `events/poll`（以及 `events/subscribe` 和 `events/stream` 的游标重放），无需编写 `check()`。自动轮询会复用 `authorize`、`match` 和 `payload`，隔离日志写入失败以保证 Webhook 仍能投递，并接受 `{ storage?, prefix?, maxEntries?, intervalMs? }`。`defineMcpEvent({ pollIntervalMs })` 和运行时的 `poll.intervalMs` 都可以接受数字或针对每个请求运行的函数（例如为付费套餐返回更短的 `nextPollMs`）。自定义 `check()` 函数还可以为每个响应返回 `nextPollMs`。如需自定义 `check` 函数，请使用 `createMcpEventLog({ storage?, prefix?, maxEntries? })`，其中 `storage` 接受 `'upstash'`、`'redis'` 或任意 `McpEventsStorage`。使用 `'upstash'` 或 `'redis'` 时，`createMcpEventLog` 会通过原子 Redis Lua `EVAL` 脚本追加记录，并通过 `MGET` / `HMGET` 进行轮询（无服务器实例之间不会出现读改写竞争，空闲轮询也不会读取条目）。

## 生产环境存储

Webhook 需要已通过身份验证的调用方（默认使用 OAuth 的 `sub`，也可配置 `webhook.principal`），生产环境还需要持久化存储。设置一次 `eventsOptions: { storage: 'upstash' }`（或 `'redis'`）即可让 Webhook 和自动轮询日志共享运行时预设，也可以分别覆盖 `webhook.storage` / `poll.storage`。`'upstash'` 通过 Web `fetch` 读取 `UPSTASH_REDIS_REST_URL` 和 `UPSTASH_REDIS_REST_TOKEN` 或 `KV_REST_API_*`。`'redis'` 通过 `ioredis` 读取 `REDIS_URL`/`KV_URL`。两者都可以在 `nuxt.config.ts` 或 `server/mcp/index.ts` 中使用，在运行时按需读取环境变量。在 `NODE_ENV=test` 下（即使设置了 Redis 环境变量）以及未设置环境变量的本地开发环境中使用内存存储。在生产环境（`NODE_ENV=production` 或 `VERCEL=1`）中，缺少环境变量会立即失败。对于其他平台，请在 `server/mcp/index.ts` 中传入自定义 `McpEventsStorage`（例如 `useStorage('mcp-events')`），并将其挂载到持久化 Nitro 存储驱动，例如 Vercel 上的 `upstash`、`redis`、`cloudflare-kv-binding`、`netlify-blobs`、`deno-kv` 或单台服务器上的 `fs`。`vercel-runtime-cache`（包括在 `$production` 中覆盖为 `vercel-runtime-cache` 的 NuxtHub `hub:kv`）和 `lru-cache` 等缓存驱动会被拒绝并报 `mcp.WEBHOOK_STORAGE_UNSUPPORTED`，因为它们会淘汰条目或在调用 `getKeys()` 时返回 `[]`。在生产环境回退到内存存储时会记录警告。投递结果（`delivered`、`retrying`、`failed`、`skipped`）会送到 `evlog()` 宽事件和 Nitro 的 `mcp:event:delivery` 钩子。要在应用自己的表中保存订阅，请传入 `webhook.subscriptions: { get, list, save, update, remove }`（`McpEventSubscriptionStore`）。`save` 会收到订阅请求，此时 `storage` 只保存待重试的投递和已验证的回调 URL。

## ChatGPT

ChatGPT 需要 Plus 或更高级别的订阅才能订阅事件，其 OAuth 提供商颁发的 JWT 访问令牌的 `aud` 必须与 MCP URL 完全一致。参阅 https://mcp-toolkit.nuxt.dev/1.x/core/events/chatgpt （eve 见 /1.x/core/events/eve，AI SDK 见 /1.x/core/events/ai-sdk）。

## 轮询投递

要支持轮询，请添加 `check(args, { cursor, maxEvents, maxAgeMs? }, event)`，返回 `{ events, cursor, hasMore?, truncated? }`。当游标为 `null` 时，只返回起始游标。

## 重放与终止

提供 `check` 后，Webhook 订阅方可以从游标处重放。请通过 `emit({ eventId, cursor, data })` 传入每次事件之后的位置。`retryEvents()` 还会通过已签名的 `terminated` 消息终止事件类型已移除或模式发生不兼容变更的订阅。撤销访问权限时，请调用 `definition.terminate({ principal, match? })`。为每次事件指定稳定的 `eventId`。

## ChatGPT 特有的协议约定

`eventsOptions.chatgpt`（默认为 `true`）只会添加 ChatGPT 读取的顶层 `capabilities.events`。错误始终使用 SEP-3415 规定的错误码（`-32023` 到 `-32027`），在 HTTP 200 响应体中返回。每条消息都会随机生成 `webhook-id`。2026-07-28 版的 `events/*` 请求需要与 `params.name` 一致的 `Mcp-Name` 请求头（否则返回 `400`/`-32020`）。官方 SDK 的 `EventsClientExtension`（2.6.0 及更高版本）在两种引擎上均可使用。参阅 https://mcp-toolkit.nuxt.dev/1.x/core/events/observability-compatibility。
