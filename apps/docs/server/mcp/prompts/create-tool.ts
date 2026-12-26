import { z } from 'zod'

export default defineMcpPrompt({
  description: '创建带类型的 MCP 工具',
  inputSchema: z.object({ purpose: z.string().describe('需要完成的任务') }),
  handler: ({ purpose }) => `创建以下 MCP 工具：${purpose}。
检查已安装的工具包版本及相邻的定义。阅读 https://mcp-toolkit.nuxt.dev/1.x/tools/define-tools 和测试版迁移指南。
在 server/mcp/tools 中创建默认导出，使用 z.object(...) 等完整的输入和输出模式。为各个参数提供描述，说明何时以及如何使用它们。
将业务逻辑保留在应用服务中。从回调事件读取已验证的身份，并对每项操作进行授权。直接返回符合输出模式的数据，或使用 toolResult 提供协议封装。
用真实的新旧客户端测试有效输入、无效输入、执行失败和授权。`,
})
