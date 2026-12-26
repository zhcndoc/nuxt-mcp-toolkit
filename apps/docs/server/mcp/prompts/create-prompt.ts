import { z } from 'zod'

export default defineMcpPrompt({
  description: '创建 MCP 提示词',
  inputSchema: z.object({ purpose: z.string().describe('需要完成的任务') }),
  handler: ({ purpose }) => `创建以下 MCP 提示词：${purpose}。
检查已安装的工具包版本，并阅读 https://mcp-toolkit.nuxt.dev/1.x/prompts/define-prompts 和测试版迁移指南。
从 server/mcp/prompts 中导出 defineMcpPrompt。使用完整模式描述输入，通过请求事件获取应用上下文。
单条用户消息可以返回字符串。需要指定角色或内容块时，请显式返回 messages 结果。请使用 arguments 条目配置补全回调，替代 SDK 的 completable 包装函数。
使用真实客户端测试提示词发现、参数、消息内容和授权。`,
})
