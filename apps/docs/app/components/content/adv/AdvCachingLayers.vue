<script setup lang="ts">
import { computed, ref } from 'vue'

type CacheMode = 'miss' | 'nitro-hit' | 'client-hit'

interface ModeConfig {
  id: CacheMode
  label: string
  unit: string
  caption: string
  clientHit: boolean
  reachesServer: boolean
  hitsNitroCache: boolean
  callsUpstream: boolean
}

const modes: ModeConfig[] = [
  {
    id: 'miss',
    label: '缓存未命中',
    unit: '完整流程',
    caption: '请求通过身份验证，运行处理程序，未命中 Nitro 缓存，获取并验证上游数据，再按 maxAge 指定的秒数缓存数据。',
    clientHit: false,
    reachesServer: true,
    hitsNitroCache: false,
    callsUpstream: true,
  },
  {
    id: 'nitro-hit',
    label: '命中 Nitro 缓存',
    unit: 'maxAge (s)',
    caption: '每次调用仍会执行身份验证、作用域检查和 outputSchema 验证。只有 defineCachedFunction 内部缓存的结果会被复用。',
    clientHit: false,
    reachesServer: true,
    hitsNitroCache: true,
    callsUpstream: false,
  },
  {
    id: 'client-hit',
    label: '命中客户端缓存',
    unit: 'ttlMs (ms)',
    caption: '如果资源公布了 cache: { ttlMs, cacheScope }，支持此功能的新版客户端会在本地复用上一次的读取结果，无需调用服务器。',
    clientHit: true,
    reachesServer: false,
    hitsNitroCache: false,
    callsUpstream: false,
  },
]

const activeMode = ref<CacheMode>('nitro-hit')
const current = computed(() => modes.find(m => m.id === activeMode.value) ?? modes[1]!)
</script>

<template>
  <figure
    class="my-6 border border-default bg-default not-prose"
    aria-label="客户端 MCP 缓存提示与服务器端 Nitro 缓存函数对比"
  >
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-default bg-muted/40 px-4 py-2.5">
      <div
        class="flex flex-wrap items-center gap-1"
        role="tablist"
        aria-label="缓存场景"
      >
        <button
          v-for="mode in modes"
          :key="mode.id"
          type="button"
          role="tab"
          :aria-selected="activeMode === mode.id"
          class="inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-xs transition-colors focus-visible:outline-2 focus-visible:outline-primary"
          :class="activeMode === mode.id
            ? 'border-primary bg-primary/10 text-highlighted'
            : 'border-transparent text-muted hover:border-default hover:text-default'"
          @click="activeMode = mode.id"
        >
          <span>{{ mode.label }}</span>
        </button>
      </div>
      <span class="grid font-mono text-[11px] text-dimmed">
        <span
          v-for="mode in modes"
          :key="mode.id"
          class="col-start-1 row-start-1"
          :class="{ invisible: mode.id !== activeMode }"
          :aria-hidden="mode.id !== activeMode"
        >{{ mode.unit }}</span>
      </span>
    </div>

    <div class="grid grid-cols-2 gap-2.5 p-4 sm:grid-cols-4">
      <div
        class="flex flex-col justify-between gap-2 border p-3 transition-colors"
        :class="current.clientHit ? 'border-primary bg-primary/8' : 'border-default bg-elevated/40'"
      >
        <div class="flex items-center justify-between gap-1">
          <UIcon
            name="i-lucide-laptop"
            class="size-3.5 shrink-0"
            :class="current.clientHit ? 'text-primary' : 'text-muted'"
          />
          <span
            class="whitespace-nowrap font-mono text-[10px] uppercase"
            :class="current.clientHit ? 'text-primary' : 'text-dimmed'"
          >
            {{ current.clientHit ? '已复用' : '发起调用' }}
          </span>
        </div>
        <div>
          <div class="font-mono text-xs font-medium text-highlighted">
            MCP 客户端
          </div>
          <p class="mt-1 font-mono text-[11px] text-muted">
            cache.ttlMs (ms)
          </p>
        </div>
      </div>

      <div
        class="flex flex-col justify-between gap-2 border p-3 transition-colors"
        :class="current.reachesServer
          ? 'border-primary/60 bg-primary/5'
          : 'border-dashed border-default bg-muted/20 opacity-50'"
      >
        <div class="flex items-center justify-between gap-1">
          <UIcon
            :name="current.reachesServer ? 'i-lucide-shield-check' : 'i-lucide-minus'"
            class="size-3.5 shrink-0"
            :class="current.reachesServer ? 'text-primary' : 'text-dimmed'"
          />
          <span
            class="whitespace-nowrap font-mono text-[10px] uppercase"
            :class="current.reachesServer ? 'text-primary' : 'text-dimmed'"
          >
            {{ current.reachesServer ? '已验证' : '已跳过' }}
          </span>
        </div>
        <div>
          <div class="font-mono text-xs font-medium text-highlighted">
            身份验证与模式
          </div>
          <p class="mt-1 text-[11px] text-muted">
            {{ current.reachesServer ? '每次请求' : '未到达' }}
          </p>
        </div>
      </div>

      <div
        class="flex flex-col justify-between gap-2 border p-3 transition-colors"
        :class="current.hitsNitroCache
          ? 'border-primary bg-primary/10'
          : current.reachesServer
            ? 'border-default bg-elevated/40'
            : 'border-dashed border-default bg-muted/20 opacity-50'"
      >
        <div class="flex items-center justify-between gap-1">
          <UIcon
            name="i-lucide-zap"
            class="size-3.5 shrink-0"
            :class="current.hitsNitroCache ? 'text-primary' : 'text-dimmed'"
          />
          <span
            class="whitespace-nowrap font-mono text-[10px] uppercase"
            :class="current.hitsNitroCache ? 'text-primary' : 'text-dimmed'"
          >
            {{ current.hitsNitroCache ? '命中' : current.reachesServer ? '未命中' : '已跳过' }}
          </span>
        </div>
        <div>
          <div class="font-mono text-xs font-medium text-highlighted">
            Nitro 缓存
          </div>
          <p class="mt-1 font-mono text-[11px] text-muted">
            maxAge (s)
          </p>
        </div>
      </div>

      <div
        class="flex flex-col justify-between gap-2 border p-3 transition-colors"
        :class="current.callsUpstream
          ? 'border-primary/60 bg-primary/5'
          : 'border-dashed border-default bg-muted/20 opacity-50'"
      >
        <div class="flex items-center justify-between gap-1">
          <UIcon
            name="i-lucide-database"
            class="size-3.5 shrink-0"
            :class="current.callsUpstream ? 'text-primary' : 'text-dimmed'"
          />
          <span
            class="whitespace-nowrap font-mono text-[10px] uppercase"
            :class="current.callsUpstream ? 'text-primary' : 'text-dimmed'"
          >
            {{ current.callsUpstream ? '已获取' : '已跳过' }}
          </span>
        </div>
        <div>
          <div class="font-mono text-xs font-medium text-highlighted">
            上游 / 数据库
          </div>
          <p class="mt-1 text-[11px] text-muted">
            {{ current.callsUpstream ? '先解析' : '已保护' }}
          </p>
        </div>
      </div>
    </div>

    <figcaption class="grid border-t border-default bg-muted/30 px-4 py-2.5 text-xs text-muted">
      <span
        v-for="mode in modes"
        :key="mode.id"
        class="col-start-1 row-start-1"
        :class="{ invisible: mode.id !== activeMode }"
        :aria-hidden="mode.id !== activeMode"
      >{{ mode.caption }}</span>
    </figcaption>
  </figure>
</template>
