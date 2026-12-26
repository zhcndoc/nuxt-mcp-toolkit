<script setup lang="ts">
import { useClipboard } from '@vueuse/core'

const MCP_ENDPOINT = 'https://mcp-toolkit.nuxt.dev/mcp'
const { copy, copied } = useClipboard()

const columns = [
  {
    title: '文档',
    links: [
      { label: '开始使用', to: '/1.x/getting-started/installation' },
      { label: '定义工具', to: '/1.x/core/tools/define-tools' },
      { label: '服务器与组合', to: '/1.x/servers/overview' },
      { label: 'OAuth 2.1 与作用域', to: '/1.x/authentication/overview' },
      { label: '从 0.x 迁移', to: '/1.x/getting-started/migration' },
    ],
  },
  {
    title: '生态系统',
    links: [
      { label: '@nuxtjs/mcp-toolkit', to: 'https://www.npmjs.com/package/@nuxtjs/mcp-toolkit', external: true },
      { label: 'nitro-mcp-toolkit', to: 'https://www.npmjs.com/package/nitro-mcp-toolkit', external: true },
      { label: '智能体技能', to: '/1.x/getting-started/agent-skills' },
      { label: 'DevTools 检查器', to: '/1.x/getting-started/inspector' },
      { label: 'llms-full.txt', to: '/llms-full.txt', external: true },
    ],
  },
  {
    title: '社区',
    links: [
      { label: 'GitHub', to: 'https://github.com/nuxt-modules/mcp-toolkit', external: true },
      { label: '版本发布', to: 'https://github.com/nuxt-modules/mcp-toolkit/releases', external: true },
      { label: 'Nuxt Discord', to: 'https://discord.com/invite/ps2h6QT', external: true },
      { label: 'MCP 规范', to: 'https://modelcontextprotocol.io', external: true },
    ],
  },
] as const

const socials = [
  { label: 'GitHub', icon: 'i-simple-icons-github', to: 'https://github.com/nuxt-modules/mcp-toolkit' },
  { label: 'Discord', icon: 'i-simple-icons-discord', to: 'https://discord.com/invite/ps2h6QT' },
  { label: 'X', icon: 'i-simple-icons-x', to: 'https://x.com/nuxt_js' },
] as const
</script>

<template>
  <footer class="border-t border-default bg-default">
    <UContainer class="py-12 sm:py-16">
      <div class="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div class="lg:col-span-5 space-y-4">
          <NuxtLink
            to="/"
            class="inline-flex items-center gap-2 text-base font-medium text-highlighted"
          >
            <UIcon
              name="custom:mcp"
              class="size-5 text-primary"
            />
            <span>Nuxt MCP Toolkit</span>
          </NuxtLink>

          <p class="text-sm text-muted max-w-sm leading-relaxed">
            为 Nuxt 和 Nitro 提供类型安全的模型上下文协议服务器，支持自动发现工具、OAuth 2.1 和内置开发工具。
          </p>

          <div class="pt-1">
            <button
              type="button"
              class="group inline-flex items-center gap-2.5 border border-default bg-muted/25 px-3 py-1.5 font-mono text-xs text-muted hover:border-primary/50 hover:text-highlighted transition-colors motion-reduce:transition-none cursor-copy focus-visible:outline-2 focus-visible:outline-primary"
              :aria-label="copied ? '已复制在线 MCP 端点' : `复制在线 MCP 端点：${MCP_ENDPOINT}`"
              @click="copy(MCP_ENDPOINT)"
            >
              <span class="size-1.5 bg-primary lp-beacon" />
              <span>{{ copied ? '已复制 mcp-toolkit.nuxt.dev/mcp' : 'mcp-toolkit.nuxt.dev/mcp' }}</span>
              <UIcon
                :name="copied ? 'i-lucide-check' : 'i-lucide-copy'"
                class="size-3.5 opacity-60 group-hover:opacity-100"
                :class="copied ? 'text-primary opacity-100' : ''"
              />
            </button>
          </div>
        </div>

        <div class="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
          <div
            v-for="col in columns"
            :key="col.title"
            class="space-y-3"
          >
            <div class="font-mono text-[11px] uppercase tracking-[0.08em] text-dimmed">
              {{ col.title }}
            </div>
            <ul class="space-y-2.5">
              <li
                v-for="link in col.links"
                :key="link.label"
              >
                <NuxtLink
                  :to="link.to"
                  :target="'external' in link && link.external ? '_blank' : undefined"
                  :rel="'external' in link && link.external ? 'noopener noreferrer' : undefined"
                  class="inline-flex items-center gap-1 text-sm text-muted hover:text-highlighted transition-colors motion-reduce:transition-none"
                >
                  <span>{{ link.label }}</span>
                  <UIcon
                    v-if="'external' in link && link.external"
                    name="i-lucide-arrow-up-right"
                    class="size-3 opacity-50"
                  />
                </NuxtLink>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </UContainer>

    <div class="border-t border-default">
      <UContainer class="py-5 flex flex-wrap items-center justify-between gap-4">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          <AppFooterLeft />
          <span>MIT 许可证 · © {{ new Date().getFullYear() }} Nuxt MCP Toolkit</span>
          <span class="hidden sm:inline text-default">·</span>
          <div class="flex items-center gap-3 font-mono text-[11px]">
            <NuxtLink
              to="/0.x/getting-started/introduction"
              class="hover:text-highlighted transition-colors"
            >
              0.x 文档
            </NuxtLink>
            <NuxtLink
              to="/1.x/getting-started/introduction"
              class="hover:text-highlighted transition-colors"
            >
              1.x 测试版
            </NuxtLink>
          </div>
        </div>

        <div class="flex items-center gap-1">
          <UButton
            v-for="social in socials"
            :key="social.label"
            :to="social.to"
            :icon="social.icon"
            :aria-label="social.label"
            target="_blank"
            rel="noopener noreferrer"
            size="sm"
            color="neutral"
            variant="ghost"
          />
          <UColorModeButton />
        </div>
      </UContainer>
    </div>
  </footer>
</template>
