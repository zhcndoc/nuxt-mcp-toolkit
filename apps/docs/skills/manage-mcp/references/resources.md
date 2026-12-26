# 资源 — 1.0

目录

- 发布一个具体的 URI
- 显式返回内容
- 使用请求上下文
- 声明 URI 模板
- 读取回调参数
- 保护每个应用回调
- 在定义上设置元数据
- 返回二进制内容
- 按需公布客户端缓存提示
- 报告读取失败

## 发布一个具体的 URI

```ts [server/mcp/resources/help.ts]
import { defineMcpResource } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpResource({
  uri: 'docs://help',
  description: 'How to use this MCP server',
  mimeType: 'text/plain',
  handler: () => 'Use the greet tool to greet someone by name.',
})
```

这样会发布 `docs://help`，名称为 `help`。URI 用于标识应用中的内容，无需使用公开 HTTP URL 或文件系统路径。

省略 `name` 和 `title` 时，它们会根据文件名推导。如果需要不同的拼写，请显式设置。同一端点内具体 URI 或公布的名称重复都会导致验证失败。

## 显式返回内容

```ts [server/mcp/resources/release-notes.ts]
import { defineMcpResource } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpResource({
  uri: 'docs://release-notes',
  description: 'Release notes for this application',
  mimeType: 'text/markdown',
  handler: uri => ({
    contents: [{
      uri: uri.href,
      mimeType: 'text/markdown',
      text: '# Release notes\n\nThe MCP endpoint supports typed results.',
    }],
  }),
})
```

内容 URI 即请求的地址。请确保内容的 MIME 元数据准确，以便客户端正确渲染。基于实际文件的资源见[文件操作](https://mcp-toolkit.nuxt.dev/1.x/guides/files-as-resources)。

## 使用请求上下文

静态处理程序接收 `(uri, event)`。从当前事件中读取已验证的用户或租户身份，将其应用于每次私有数据查询。共享定义不得在初始化时捕获某个用户的身份。

URI 包含变量时请参阅[模板](https://mcp-toolkit.nuxt.dev/1.x/core/resources/resource-templates)，二进制内容和客户端缓存提示见[元数据和错误](https://mcp-toolkit.nuxt.dev/1.x/core/resources/define-resources)。

## 声明 URI 模板

```ts [server/mcp/resources/guides.ts]
import { defineMcpResource } from '@nuxtjs/mcp-toolkit/server'
import { z } from 'zod'

const guides: Record<string, string> = {
  installation: 'Install the module and add it to nuxt.config.ts.',
  caching: 'Cache reusable application work with Nitro cached functions.',
}

export default defineMcpResource({
  uriTemplate: 'docs://guides/{slug}',
  description: 'Read an application guide',
  mimeType: 'text/plain',
  list: () => Object.keys(guides).map(slug => ({
    name: slug,
    uri: `docs://guides/${slug}`,
  })),
  complete: ({ argument }) => ({
    values: Object.keys(guides).filter(slug => slug.startsWith(argument.value)),
  }),
  handler: (_uri, variables) => {
    const { slug } = z.object({ slug: z.string().min(1) }).parse(variables)
    const guide = guides[slug]
    if (guide === undefined) throw new Error('Guide not found')
    return guide
  },
})
```

工具包通过共享引擎的模板辅助函数编译 `uriTemplate`。不要构造 SDK 的 `ResourceTemplate`，也不要使用旧的嵌套资源元数据约定。

## 读取回调参数

| 回调 | 参数 | 返回值 |
| --- | --- | --- |
| `handler` | `(uri, variables, event)` | 文本或 `{ contents }` |
| `list` | `event` | 资源描述符数组 |
| `complete` | `({ argument, arguments }, event)` | `{ values, total?, hasMore? }` |

`argument` 包含变量名和当前前缀。`arguments` 包含客户端发送的已解析值。建议或枚举依赖已验证的身份时，请使用当前事件。

`list` 直接返回描述符数组，无需嵌套在 `{ resources }` 对象中。列出模板和读取成员属于不同操作。访问数据库或存储之前，请先验证应用特有的标识符。

## 保护每个应用回调

资源的 `scopes` 控制读取、模板枚举和补全权限。缺少作用域时，应用回调不会运行。未经授权的模板枚举会使 `resources/list` 失败，工具包不会悄悄返回部分列表。通过端点的身份验证后，静态定义元数据仍可见。

参阅 [OAuth 作用域](https://mcp-toolkit.nuxt.dev/1.x/authentication/scopes)和[资源组织](https://mcp-toolkit.nuxt.dev/1.x/servers/catalogs)。

## 在定义上设置元数据

`description`、`mimeType`、`icons`、`group`、`tags`、`scopes` 和 `_meta` 都是顶层属性。MCP 的 `_meta` 携带扩展元数据。对于分组、标签和作用域，请使用工具包提供的带类型的属性。

## 返回二进制内容

```ts [server/mcp/resources/pixel.ts]
import { defineMcpResource } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpResource({
  uri: 'images://pixel',
  description: 'A one-pixel PNG example',
  mimeType: 'image/png',
  handler: uri => ({
    contents: [{
      uri: uri.href,
      mimeType: 'image/png',
      blob: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
    }],
  }),
})
```

文本内容使用 `text`，二进制内容使用 base64 编码的 `blob`。工具媒体辅助函数用于工具内容块，资源内容应使用资源结果结构。

## 按需公布客户端缓存提示

```ts [server/mcp/resources/cached-help.ts]
import { defineMcpResource } from '@nuxtjs/mcp-toolkit/server'

export default defineMcpResource({
  uri: 'docs://help',
  description: 'How to use this MCP server',
  mimeType: 'text/plain',
  cache: { ttlMs: 60_000, cacheScope: 'public' },
  handler: () => 'Use the greet tool to greet someone by name.',
})
```

这里的 `cache` 是共享引擎的客户端缓存提示对象。它以毫秒为单位，不会在服务器端缓存处理程序的执行结果。公共缓存提示仅适用于可在不同授权上下文之间复用的内容。旧版客户端可能无法识别这些新版提示。

要在服务器端缓存操作结果，请使用基于 Nitro 缓存的应用函数，对于私有数据，缓存键需包含已验证的身份。参阅[服务器端缓存](https://mcp-toolkit.nuxt.dev/1.x/advanced/runtime/caching)。

## 报告读取失败

无法完成读取时请抛出错误。资源没有工具那样的 `isError` 结果，如果在 `contents` 中返回错误文本，客户端就会将其作为内容展示。请确保公开错误消息适合调用方阅读，并将私有诊断信息记录在应用日志中。
