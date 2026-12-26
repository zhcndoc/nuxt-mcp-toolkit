import { z } from 'zod'

export default defineMcpPrompt({
  description: '测试 MCP 行为和模型的工具选择',
  inputSchema: z.object({ purpose: z.string().describe('需要完成的任务') }),
  handler: ({ purpose }) => `为以下 MCP 行为构建评估：${purpose}。
检查项目现有的测试设置，并阅读 https://mcp-toolkit.nuxt.dev/1.x/advanced/testing 。
使用真实的 MCP 客户端，针对自动发现、输入验证、输出结构、授权和错误执行确定性检查。覆盖新版和旧版协议流程。
使用 Evalite 评估模型的工具选择，涵盖真实的用户请求、预期的工具选择、所需参数和不应运行任何工具的情况。将模型评估与协议回归测试分开。
使用脱敏后的测试数据，运行评估，并报告实际结果及所有未能运行的检查。`,
})
