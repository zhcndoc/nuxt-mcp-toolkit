import { z } from 'zod'

export default defineMcpPrompt({
  description: '创建 MCP 资源',
  inputSchema: z.object({ purpose: z.string().describe('需要完成的任务') }),
  handler: ({ purpose }) => `创建以下 MCP 资源：${purpose}。
检查已安装的工具包版本，并阅读 https://mcp-toolkit.nuxt.dev/1.x/resources/define-resources 和测试版迁移指南。
在 server/mcp/resources 中使用 defineMcpResource。固定资源使用 uri，带参数的资源使用 uriTemplate。将 mimeType 和其他元数据放在顶层。
返回文本或显式的 contents 结果。模板枚举应返回描述符。根据当前请求上下文对读取、枚举和补全进行授权。
使用真实客户端测试资源列表和读取行为，包括资源缺失和未经授权的请求。`,
})
