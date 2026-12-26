<script setup lang="ts">
import { ref } from 'vue'

type Lane = 'both' | 'public' | 'admin'

const activeLane = ref<Lane>('both')
</script>

<template>
  <figure
    class="my-6 border border-default bg-default not-prose"
    aria-label="相互隔离的公共 MCP 服务器和管理用 MCP 服务器架构"
  >
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-default bg-muted/40 px-4 py-2.5">
      <span class="font-mono text-xs font-medium text-highlighted">一个 Nuxt 应用 · 两台相互隔离的 MCP 服务器</span>
      <div
        class="flex items-center gap-1"
        role="tablist"
        aria-label="突出显示服务器通道"
      >
        <button
          v-for="option in ([
            { id: 'both', label: '两者' },
            { id: 'public', label: '/mcp' },
            { id: 'admin', label: '/mcp/admin' },
          ] as const)"
          :key="option.id"
          type="button"
          role="tab"
          :aria-selected="activeLane === option.id"
          class="border px-2 py-0.5 font-mono text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-primary"
          :class="activeLane === option.id
            ? 'border-primary bg-primary/10 text-highlighted'
            : 'border-transparent text-muted hover:border-default hover:text-default'"
          @click="activeLane = option.id"
        >
          {{ option.label }}
        </button>
      </div>
    </div>

    <div class="grid gap-3 p-4 md:grid-cols-2">
      <div
        class="flex flex-col gap-3 border p-3.5 transition-opacity"
        :class="[
          activeLane === 'admin' ? 'opacity-40 border-default' : 'border-default bg-elevated/30',
          activeLane === 'public' ? 'border-primary bg-primary/5' : '',
        ]"
      >
        <div class="flex items-center justify-between gap-2 border-b border-default pb-2">
          <span class="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-highlighted">
            <UIcon
              name="i-lucide-globe"
              class="size-3.5 text-primary"
            />
            /mcp
          </span>
          <span class="border border-default bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] text-muted">
            公共目录清单
          </span>
        </div>

        <div class="space-y-2 text-xs">
          <div class="flex items-center justify-between border border-default bg-default px-2.5 py-1.5 font-mono text-[11px]">
            <span class="text-muted">目录</span>
            <span class="text-highlighted">server/mcp/</span>
          </div>
          <div class="flex items-center justify-between border border-default bg-default px-2.5 py-1.5 font-mono text-[11px]">
            <span class="text-muted">身份验证</span>
            <span class="text-default">公开（只读文档）</span>
          </div>
          <div class="border border-default bg-default px-2.5 py-2 font-mono text-[11px] text-default">
            <span class="text-dimmed">tools/</span> search-documentation.ts
          </div>
        </div>
      </div>

      <div
        class="flex flex-col gap-3 border p-3.5 transition-opacity"
        :class="[
          activeLane === 'public' ? 'opacity-40 border-default' : 'border-primary/60 bg-primary/5',
        ]"
      >
        <div class="flex items-center justify-between gap-2 border-b border-default pb-2">
          <span class="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-highlighted">
            <UIcon
              name="i-lucide-shield-user"
              class="size-3.5 text-primary"
            />
            /mcp/admin
          </span>
          <span class="border border-primary/40 bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] text-primary">
            仅限团队
          </span>
        </div>

        <div class="space-y-2 text-xs">
          <div class="flex items-center justify-between border border-default bg-default px-2.5 py-1.5 font-mono text-[11px]">
            <span class="text-muted">目录</span>
            <span class="text-highlighted">server/mcp-admin/</span>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 border border-default bg-default px-2.5 py-1.5 font-mono text-[11px]">
            <span class="text-primary">Better Auth JWT</span>
            <span class="text-dimmed">→</span>
            <span class="text-highlighted">authorize(sub)</span>
            <span class="text-dimmed">→</span>
            <span class="text-default">scopes</span>
          </div>
          <div class="border border-default bg-default px-2.5 py-2 font-mono text-[11px] leading-relaxed text-default">
            <div><span class="text-dimmed">tools/</span> feedback-stats, list-feedback, search-console-analytics</div>
            <div><span class="text-dimmed">prompts/</span> summarize-feedback, weekly-digest</div>
          </div>
        </div>
      </div>
    </div>

    <figcaption class="border-t border-default bg-muted/30 px-4 py-2.5 text-xs text-muted">
      每台服务器只扫描自己的目录。连接到 <code class="font-mono text-default">/mcp</code> 的公共客户端不会从 <code class="font-mono text-default">tools/list</code> 收到管理工具的名称、描述或提示词。
    </figcaption>
  </figure>
</template>
