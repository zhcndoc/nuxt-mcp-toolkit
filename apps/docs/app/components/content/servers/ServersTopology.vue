<script setup lang="ts">
type FocusServer = 'all' | 'public' | 'admin'

const focus = ref<FocusServer>('all')

const tabs: { id: FocusServer, label: string }[] = [
  { id: 'all', label: '两台服务器' },
  { id: 'public', label: '/mcp（公开）' },
  { id: 'admin', label: '/mcp/admin (OAuth)' },
]
</script>

<template>
  <figure
    role="figure"
    aria-label="一个 Nuxt 应用中的独立 MCP 服务器，公共端点 /mcp 扫描 server/mcp，受身份验证保护的端点 /mcp/admin 扫描 server/mcp-admin"
    class="not-prose my-6 border border-default bg-default"
  >
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-default bg-elevated/60 px-4 py-2.5">
      <div class="flex items-center gap-2 text-xs font-mono text-muted">
        <UIcon
          name="i-lucide-layers"
          class="size-3.5 text-primary"
        />
        <span>nuxt.config.ts → mcp.servers</span>
      </div>

      <div
        class="flex items-center gap-1"
        role="group"
        aria-label="突出显示服务器通道"
      >
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          :aria-pressed="focus === tab.id"
          class="px-2 py-1 text-xs font-mono transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
          :class="focus === tab.id
            ? 'bg-primary/15 text-primary font-medium'
            : 'text-muted hover:text-highlighted'"
          @click="focus = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-default">
      <!-- Public server lane -->
      <div
        class="p-4 transition-opacity duration-200 motion-reduce:transition-none cursor-pointer"
        :class="focus === 'admin' ? 'opacity-35 hover:opacity-70' : 'opacity-100'"
        @click="focus = focus === 'public' ? 'all' : 'public'"
      >
        <div class="flex items-center justify-between gap-2 mb-3">
          <div class="flex items-center gap-2">
            <span class="size-2 bg-emerald-500 shrink-0" />
            <span class="font-mono text-xs font-semibold text-highlighted">default</span>
          </div>
          <span class="border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
            公开
          </span>
        </div>

        <!-- Scanned directory -->
        <div class="border border-default bg-muted/40 p-3">
          <div class="flex items-center gap-1.5 font-mono text-xs font-medium text-highlighted mb-2">
            <UIcon
              name="i-lucide-folder-open"
              class="size-3.5 text-muted"
            />
            <span>server/mcp/</span>
          </div>
          <ul class="space-y-1 font-mono text-xs text-muted pl-5">
            <li class="flex items-center justify-between gap-2">
              <span class="text-default">index.ts</span>
              <span class="text-[11px] text-muted">name, instructions</span>
            </li>
            <li class="flex items-center justify-between gap-2">
              <span class="text-default">tools/search.ts</span>
              <span class="text-[11px] text-muted">tool</span>
            </li>
          </ul>
        </div>

        <!-- Animated flow connector -->
        <div
          class="flex items-center justify-center py-1"
          aria-hidden="true"
        >
          <svg
            width="24"
            height="28"
            viewBox="0 0 24 28"
            fill="none"
            class="overflow-visible"
          >
            <line
              x1="12"
              y1="0"
              x2="12"
              y2="24"
              class="stroke-emerald-500/35"
              stroke-width="1.5"
            />
            <line
              x1="12"
              y1="0"
              x2="12"
              y2="24"
              class="stroke-emerald-500 topology-pulse"
              stroke-width="1.5"
              stroke-dasharray="4 10"
            />
            <path
              d="M8.5 20.5L12 24.5L15.5 20.5"
              class="stroke-emerald-500"
              stroke-width="1.5"
              stroke-linecap="square"
            />
          </svg>
        </div>

        <!-- Mounted endpoint -->
        <div class="border border-emerald-500/35 bg-emerald-500/5 p-3">
          <div class="flex items-center justify-between gap-2">
            <span class="font-mono text-xs font-semibold text-highlighted">/mcp</span>
            <span class="font-mono text-[11px] text-muted">1 个工具</span>
          </div>
          <p class="mt-1.5 text-xs text-muted">
            仅提供 <code class="font-mono text-default">search</code> 。管理工具不会进入这个注册表。
          </p>
        </div>
      </div>

      <!-- Admin server lane -->
      <div
        class="p-4 transition-opacity duration-200 motion-reduce:transition-none cursor-pointer"
        :class="focus === 'public' ? 'opacity-35 hover:opacity-70' : 'opacity-100'"
        @click="focus = focus === 'admin' ? 'all' : 'admin'"
      >
        <div class="flex items-center justify-between gap-2 mb-3">
          <div class="flex items-center gap-2">
            <span class="size-2 bg-amber-500 shrink-0" />
            <span class="font-mono text-xs font-semibold text-highlighted">admin</span>
          </div>
          <span class="border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[11px] text-amber-700 dark:text-amber-400">
            OAuth + authorize
          </span>
        </div>

        <!-- Scanned directory -->
        <div class="border border-default bg-muted/40 p-3">
          <div class="flex items-center gap-1.5 font-mono text-xs font-medium text-highlighted mb-2">
            <UIcon
              name="i-lucide-folder-lock"
              class="size-3.5 text-muted"
            />
            <span>server/mcp-admin/</span>
          </div>
          <ul class="space-y-1 font-mono text-xs text-muted pl-5">
            <li class="flex items-center justify-between gap-2">
              <span class="text-default">index.ts</span>
              <span class="text-[11px] text-muted">oauth, authorize</span>
            </li>
            <li class="flex items-center justify-between gap-2">
              <span class="text-default">tools/list-feedback.ts</span>
              <span class="text-[11px] text-muted">tool</span>
            </li>
            <li class="flex items-center justify-between gap-2">
              <span class="text-default">prompts/weekly-digest.ts</span>
              <span class="text-[11px] text-muted">提示词</span>
            </li>
          </ul>
        </div>

        <!-- Animated flow connector -->
        <div
          class="flex items-center justify-center py-1"
          aria-hidden="true"
        >
          <svg
            width="24"
            height="28"
            viewBox="0 0 24 28"
            fill="none"
            class="overflow-visible"
          >
            <line
              x1="12"
              y1="0"
              x2="12"
              y2="24"
              class="stroke-amber-500/35"
              stroke-width="1.5"
            />
            <line
              x1="12"
              y1="0"
              x2="12"
              y2="24"
              class="stroke-amber-500 topology-pulse"
              stroke-width="1.5"
              stroke-dasharray="4 10"
            />
            <path
              d="M8.5 20.5L12 24.5L15.5 20.5"
              class="stroke-amber-500"
              stroke-width="1.5"
              stroke-linecap="square"
            />
          </svg>
        </div>

        <!-- Mounted endpoint -->
        <div class="border border-amber-500/35 bg-amber-500/5 p-3">
          <div class="flex items-center justify-between gap-2">
            <span class="font-mono text-xs font-semibold text-highlighted">/mcp/admin</span>
            <span class="font-mono text-[11px] text-muted">1 个工具，1 个提示词</span>
          </div>
          <p class="mt-1.5 text-xs text-muted">
            自动挂载 <code class="font-mono text-default">/.well-known/oauth-protected-resource/mcp/admin</code> 。
          </p>
        </div>
      </div>
    </div>

    <figcaption class="border-t border-default bg-elevated/40 px-4 py-2 text-xs text-muted">
      每台服务器都会从自己的目录构建独立的注册表。私有定义绝不会加载到 <code class="font-mono text-default">/mcp</code>。
    </figcaption>
  </figure>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .topology-pulse {
    animation: topology-flow 1.8s linear infinite;
  }
}

@keyframes topology-flow {
  from {
    stroke-dashoffset: 14;
  }
  to {
    stroke-dashoffset: 0;
  }
}
</style>
