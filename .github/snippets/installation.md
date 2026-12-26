本分支介绍 1.0 测试版 API，要求使用 Nuxt 4.6 或更高版本。请明确指定安装测试版：

```sh
pnpm add @nuxtjs/mcp-toolkit@beta zod
```

首个测试版发布前，请原样使用已通过审核的 PR 中提供的软件包预览命令。只要 `latest` 仍指向稳定版 0.x，安装时不指定版本就会选用该版本。

请按照 [Nuxt 包指南](packages/nuxt-mcp-toolkit/README.md)注册模块并创建带类型的定义。现有应用请遵循[迁移指南](apps/docs/content/1.getting-started/7.beta-migration.md)。
