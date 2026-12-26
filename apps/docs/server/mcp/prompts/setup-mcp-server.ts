export default defineMcpPrompt({
  description: '使用共享的 1.0 引擎设置 Nuxt MCP 服务器',
  handler: () => `检查已安装的 Nuxt 版本和项目结构，然后阅读 https://mcp-toolkit.nuxt.dev/1.x/getting-started/installation 。
安装 @nuxtjs/mcp-toolkit 和一个 Standard Schema 库，将模块添加到 nuxt.config.ts，在 server/mcp/{tools,resources,prompts} 下编写默认导出。
使用 z.object(...) 等完整模式和接收请求事件的回调，并为结构化数据显式设置输出模式。
通过 mcp.servers 配置独立端点。使用已验证的身份和端点身份验证，保留对两代协议的支持，并为不具备可选能力的客户端提供回退方案。
测试版推迟了内置 MCP Apps 的发布。请使用真实客户端和生产构建验证发现与调用。`,
})
