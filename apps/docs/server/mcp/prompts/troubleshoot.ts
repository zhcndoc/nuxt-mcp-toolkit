import { z } from 'zod'

export default defineMcpPrompt({
  description: '诊断 MCP 集成问题',
  inputSchema: z.object({ problem: z.string().describe('要排查的问题') }),
  handler: ({ purpose }) => `排查以下 MCP 问题：${purpose}。
记录已安装的工具包、Nuxt、客户端和协议版本，以及确切的请求和实际错误。套用旧版本的示例前，请阅读 https://mcp-toolkit.nuxt.dev/1.x/getting-started/migration 。
如果发现失败，请检查端点配置的目录、层覆盖、构建报告和生成的服务器定义。每个端点都有自己的目录清单。
如果调用失败，请检查完整的模式、请求头与元数据、当前授权上下文，以及客户端是否支持所请求的能力。请将流的取消与普通请求错误分开检查。
使用真实 MCP 客户端复现问题，并保留一项针对根本原因的回归测试。修复出错的层，不要恢复已移除的会话辅助函数、SDK 包装函数、Code Mode 或内置 Apps。`,
})
