<script setup lang="ts">
defineProps<{
  to?: string
  linkLabel?: string
}>()

const views = [
  { id: 'trace', label: 'OpenTelemetry 链路', icon: 'i-lucide-chart-no-axes-gantt' },
  { id: 'event', label: 'evlog 宽事件', icon: 'i-lucide-scroll-text' },
  { id: 'vercel', label: 'Vercel MCP', icon: 'i-simple-icons-vercel' },
] as const
type View = typeof views[number]['id']
const activeView = ref<View>('trace')

// The trace plays once when it scrolls into view; switching back to it or Replay plays it again.
const MS_PER_PERCENT = 22
const panel = useTemplateRef('panel')
const run = ref(0)
const playing = ref(false)
const settled = computed(() => run.value > 0 && !playing.value)
let finished: ReturnType<typeof setTimeout> | undefined

function play() {
  clearTimeout(finished)
  run.value++
  playing.value = true
  finished = setTimeout(() => (playing.value = false), 100 * MS_PER_PERCENT)
}

function show(view: View) {
  activeView.value = view
  if (view === 'trace') play()
}

let observer: IntersectionObserver | undefined

// The Vercel view streams calls from a fixed sequence, so the server and client renders match.
type Outcome = 'success' | 'tool_error' | 'execution_failure' | 'request_error'
interface Call { id: number, client: string, span: string, outcome: Outcome, duration: number }

const sequence: Omit<Call, 'id'>[] = [
  { client: 'claude-code', span: 'tools/call search-orders', outcome: 'success', duration: 84 },
  { client: 'cursor', span: 'tools/list', outcome: 'success', duration: 6 },
  { client: 'chatgpt', span: 'tools/call get-order', outcome: 'success', duration: 41 },
  { client: 'opencode', span: 'resources/read docs://help', outcome: 'success', duration: 12 },
  { client: 'claude-code', span: 'tools/call refund', outcome: 'tool_error', duration: 63 },
  { client: 'ai-sdk', span: 'tools/call search-orders', outcome: 'success', duration: 97 },
  { client: 'vscode', span: 'prompts/get summarize', outcome: 'success', duration: 9 },
  { client: 'cursor', span: 'tools/call', outcome: 'request_error', duration: 3 },
  { client: 'chatgpt', span: 'tools/call list-products', outcome: 'success', duration: 58 },
  { client: 'claude-code', span: 'tools/call get-order', outcome: 'success', duration: 37 },
  { client: 'node', span: 'tools/call refund', outcome: 'execution_failure', duration: 212 },
  { client: 'opencode', span: 'tools/call search-orders', outcome: 'success', duration: 76 },
]

const outcomeClass: Record<Outcome, string> = {
  success: 'text-success border-success/30 bg-success/10',
  tool_error: 'text-error border-error/30 bg-error/10',
  execution_failure: 'text-error border-error/30 bg-error/10',
  request_error: 'text-warning border-warning/30 bg-warning/10',
}

const clientColors: Record<string, string> = {
  'claude-code': 'bg-primary',
  'cursor': 'bg-info',
  'chatgpt': 'bg-inverted',
  'opencode': 'bg-warning',
}

const WINDOW = 12
let nextCall = 0
function take(): Call {
  const call = { id: nextCall, ...sequence[nextCall % sequence.length]! }
  nextCall++
  return call
}

const history = ref<Call[]>(Array.from({ length: WINDOW }, take).reverse())
const totalCalls = ref(1280 + WINDOW)
const feed = computed(() => history.value.slice(0, 5))
const failedCall = (call: Call) => call.outcome === 'tool_error' || call.outcome === 'execution_failure'
const errorRate = computed(() => Math.round((history.value.filter(failedCall).length / history.value.length) * 100))
const p95 = computed(() => {
  const sorted = history.value.map(call => call.duration).sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]
})
const clientShare = computed(() => {
  const counts = new Map<string, number>()
  for (const call of history.value) {
    const name = call.client in clientColors ? call.client : 'other'
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return [...counts]
    .sort(([a, countA], [b, countB]) => (a === 'other' ? 1 : b === 'other' ? -1 : countB - countA))
    .map(([name, count]) => ({ name, share: (count / history.value.length) * 100, color: clientColors[name] ?? 'bg-accented' }))
})

let visible = false
let ticker: ReturnType<typeof setInterval> | undefined
let visibility: IntersectionObserver | undefined

onMounted(() => {
  observer = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) return
    play()
    observer?.disconnect()
  }, { threshold: 0.4 })
  if (panel.value) observer.observe(panel.value)

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !panel.value) return
  visibility = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting)
  })
  visibility.observe(panel.value)
  ticker = setInterval(() => {
    if (!visible || document.hidden || activeView.value !== 'vercel') return
    history.value = [take(), ...history.value].slice(0, WINDOW)
    totalCalls.value++
  }, 1600)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  visibility?.disconnect()
  clearTimeout(finished)
  clearInterval(ticker)
})

const lifecycle = [
  { icon: 'i-lucide-arrow-down-to-line', title: '请求', description: '方法、会话、协议版本、客户端、HTTP 状态码和耗时。' },
  { icon: 'i-lucide-key-round', title: '身份验证决策', description: '身份验证、authorize 拒绝、缺少作用域的情况以及对应的调用方。' },
  { icon: 'i-lucide-wrench', title: '工具、资源和提示词调用', description: '每次调用的名称、分组、标签、参数、结果和耗时。' },
  { icon: 'i-lucide-circle-alert', title: '操作结果', description: 'success、tool_error、error、refused、cancelled 或 input_required。' },
  { icon: 'i-lucide-eye-off', title: '内置脱敏', description: '可选择采集参数和结果，采集的数据会经过您的脱敏规则处理。' },
  { icon: 'i-lucide-feather', title: '不使用时无额外开销', description: 'h3-mcp 与 SDK 引擎提供相同的事件。没有观察器时无需额外封装。' },
] as const

const integrations = ['Vercel', 'evlog', 'OpenTelemetry', 'Sentry', 'Datadog', 'Pino', '自定义指标'] as const

// Offsets and widths in percent of the client's 42 ms call.
const spans = [
  { name: 'claude-code tools/call', detail: '客户端 span，来自 traceparent', start: 0, width: 100, depth: 0, status: 'error' },
  { name: 'tools/call refund', detail: 'gen_ai.tool.name refund', start: 8, width: 88, depth: 1, status: 'error' },
  { name: 'db.query orders', detail: '您的嵌套 span', start: 12, width: 52, depth: 2, status: 'ok' },
  { name: 'payments.refund', detail: '您的 span，状态为 ERROR', start: 68, width: 26, depth: 2, status: 'error' },
] as const

const attributes = [
  ['mcp.method.name', 'tools/call'],
  ['gen_ai.tool.name', 'refund'],
  ['gen_ai.operation.name', 'execute_tool'],
  ['jsonrpc.request.id', '7'],
  ['mcp.protocol.version', '2026-07-28'],
  ['error.type', 'internal_error'],
] as const
</script>

<template>
  <UPageSection
    :ui="{
      root: 'border-t border-default bg-default',
      container: 'py-16 sm:py-22 lg:py-26',
      title: 'text-left',
      description: 'text-left',
    }"
  >
    <template #title>
      <ChromaText>
        <slot
          name="title"
          mdc-unwrap="p"
        />
      </ChromaText>
    </template>

    <template #description>
      <slot
        name="description"
        mdc-unwrap="p"
      />
    </template>

    <div class="border-t border-l border-default">
      <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <ul class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 border-r border-b border-default">
          <li
            v-for="item in lifecycle"
            :key="item.title"
            class="flex items-start gap-3 border-b last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0 lg:[&:nth-last-child(2)]:border-b border-default px-5 py-3.5"
          >
            <UIcon
              :name="item.icon"
              class="mt-0.5 size-4 shrink-0 text-primary"
            />
            <div class="min-w-0">
              <div class="text-sm font-semibold text-highlighted">
                {{ item.title }}
              </div>
              <p class="text-xs text-muted leading-relaxed">
                {{ item.description }}
              </p>
            </div>
          </li>
        </ul>

        <div
          ref="panel"
          class="min-w-0 flex flex-col border-r border-b border-default"
        >
          <div class="flex items-center justify-between gap-2 border-b border-default bg-muted/40 px-3.5 py-2">
            <div
              class="flex items-center gap-1 overflow-x-auto"
              role="tablist"
              aria-label="可观测性输出"
            >
              <button
                v-for="view in views"
                :key="view.id"
                type="button"
                role="tab"
                :aria-selected="activeView === view.id"
                class="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-150 motion-reduce:transition-none cursor-pointer"
                :class="activeView === view.id
                  ? 'bg-default text-highlighted border border-default'
                  : 'text-muted hover:text-highlighted border border-transparent'"
                @click="show(view.id)"
              >
                <UIcon
                  :name="view.icon"
                  class="size-3.5"
                />
                {{ view.label }}
              </button>
            </div>
            <span
              v-if="activeView === 'vercel'"
              class="hidden sm:inline-flex items-center gap-1.5 font-mono text-[11px] truncate text-muted"
            >
              <span class="size-1.5 bg-success animate-pulse motion-reduce:animate-none" />
              /mcp · 实时 · 零配置
            </span>
            <span
              v-else
              class="hidden sm:inline-flex items-center gap-1.5 font-mono text-[11px] truncate"
              :class="settled ? 'text-error' : 'text-muted'"
            >
              <span
                class="size-1.5"
                :class="settled ? 'bg-error' : 'bg-primary animate-pulse motion-reduce:animate-none'"
              />
              {{ settled ? 'tools/call refund · 错误 · 42 毫秒' : 'tools/call refund · 运行中…' }}
            </span>
          </div>

          <div class="grid flex-1 bg-muted/10">
            <div
              :class="{ invisible: activeView !== 'event' }"
              :aria-hidden="activeView !== 'event'"
              role="tabpanel"
              class="col-start-1 row-start-1 *:my-0 [&_pre]:!border-0 [&_pre]:!my-0"
            >
              <slot name="event" />
            </div>

            <div
              :class="{ invisible: activeView !== 'vercel' }"
              :aria-hidden="activeView !== 'vercel'"
              role="tabpanel"
              class="col-start-1 row-start-1 font-mono text-[11px]"
            >
              <dl class="grid grid-cols-3 border-b border-default">
                <div
                  v-for="stat in [
                    { label: '调用次数', value: totalCalls.toLocaleString('en-US') },
                    { label: '错误率', value: `${errorRate}%` },
                    { label: 'P95', value: `${p95}ms` },
                  ]"
                  :key="stat.label"
                  class="border-r border-default px-4 py-3 last:border-r-0"
                >
                  <dt class="text-[10px] uppercase tracking-wide text-dimmed">
                    {{ stat.label }}
                  </dt>
                  <dd class="mt-1 text-base font-semibold tabular-nums text-highlighted">
                    {{ stat.value }}
                  </dd>
                </div>
              </dl>

              <div class="border-b border-default px-4 py-3">
                <div class="flex h-1.5 overflow-hidden bg-muted">
                  <div
                    v-for="client in clientShare"
                    :key="client.name"
                    class="h-full transition-[width] duration-500 motion-reduce:transition-none"
                    :class="client.color"
                    :style="{ width: `${client.share}%` }"
                  />
                </div>
                <ul class="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                  <li
                    v-for="client in clientShare"
                    :key="client.name"
                    class="flex items-center gap-1 text-[10px] text-muted"
                  >
                    <span
                      class="size-1.5"
                      :class="client.color"
                    />
                    {{ client.name }}
                  </li>
                </ul>
              </div>

              <TransitionGroup
                tag="ul"
                name="call-row"
                class="relative overflow-hidden"
              >
                <li
                  v-for="call in feed"
                  :key="call.id"
                  class="grid grid-cols-[5.5rem_minmax(0,1fr)_auto_3rem] items-center gap-3 border-b border-default px-4 py-2"
                >
                  <span class="truncate text-muted">{{ call.client }}</span>
                  <span class="truncate text-highlighted">{{ call.span }}</span>
                  <span
                    class="border px-1.5 py-0.5 text-[10px] leading-none"
                    :class="outcomeClass[call.outcome]"
                  >{{ call.outcome }}</span>
                  <span class="text-right tabular-nums text-dimmed">{{ call.duration }}ms</span>
                </li>
              </TransitionGroup>

              <p class="px-4 py-3 font-sans text-xs text-muted leading-relaxed">
                在 Vercel 上，无需安装额外依赖即可将 MCP span 发送到 Vercel 的追踪系统。在 <span class="text-highlighted">Settings › Tracing</span>下添加采样规则，即可在 Vercel 的 MCP 可观测性视图中按客户端、工具和结果查看调用。
              </p>
            </div>

            <div
              :key="run"
              role="tabpanel"
              :aria-hidden="activeView !== 'trace'"
              class="trace col-start-1 row-start-1 p-4 space-y-3 sm:space-y-1.5 font-mono text-[11px]"
              :class="{ 'trace-idle': run === 0, 'invisible': activeView !== 'trace' }"
            >
              <div
                v-for="span in spans"
                :key="span.name"
                class="grid grid-cols-1 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] items-center gap-x-3 gap-y-1"
              >
                <div
                  class="min-w-0 trace-label"
                  :style="{ paddingLeft: `${span.depth * 0.9}rem`, animationDelay: `${span.start * MS_PER_PERCENT}ms` }"
                >
                  <div
                    class="truncate"
                    :class="span.status === 'error' ? 'text-error' : 'text-highlighted'"
                  >
                    {{ span.name }}
                  </div>
                  <div class="truncate text-dimmed">
                    {{ span.detail }}
                  </div>
                </div>
                <div class="relative h-4 bg-muted/30">
                  <div
                    class="trace-bar absolute inset-y-0"
                    :class="span.status === 'error' ? 'bg-error/70' : 'bg-primary/70'"
                    :style="{
                      left: `${span.start}%`,
                      width: `${span.width}%`,
                      animationDelay: `${span.start * MS_PER_PERCENT}ms`,
                      animationDuration: `${span.width * MS_PER_PERCENT}ms`,
                    }"
                  />
                </div>
              </div>

              <dl
                class="trace-attributes mt-4 grid grid-cols-1 sm:grid-cols-2 border-t border-l border-default"
                :style="{ animationDelay: `${100 * MS_PER_PERCENT}ms` }"
              >
                <div
                  v-for="[key, value] in attributes"
                  :key="key"
                  class="flex items-center justify-between gap-3 border-r border-b border-default px-3 py-2"
                >
                  <dt class="truncate text-dimmed">
                    {{ key }}
                  </dt>
                  <dd
                    class="truncate"
                    :class="key === 'error.type' ? 'text-error' : 'text-highlighted'"
                  >
                    {{ value }}
                  </dd>
                </div>
              </dl>

              <div class="flex items-start justify-between gap-4 pt-3">
                <p class="font-sans text-xs text-muted leading-relaxed">
                  内置追踪按 MCP 语义约定为每个 span 命名，延续客户端的 <code class="font-mono text-highlighted">traceparent</code>，并将自定义 span 嵌套在本次调用之下。
                </p>
                <button
                  type="button"
                  class="shrink-0 font-mono text-xs text-muted hover:text-primary transition-colors motion-reduce:transition-none cursor-pointer"
                  @click="play"
                >
                  ↺ 重播
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 border-r border-b border-default bg-muted/15 px-5 py-3">
        <p class="font-mono text-[11px] text-dimmed">
          支持
          <template
            v-for="(integration, index) in integrations"
            :key="integration"
          >
            <span v-if="index > 0"> · </span>
            <span class="text-toned">{{ integration }}</span>
          </template>
        </p>
        <NuxtLink
          v-if="to"
          :to="to"
          class="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-primary transition-colors motion-reduce:transition-none"
        >
          <span>{{ linkLabel || '阅读可观测性文档' }}</span>
          <UIcon
            name="i-lucide-arrow-right"
            class="size-3.5 text-primary"
          />
        </NuxtLink>
      </div>
    </div>
  </UPageSection>
</template>

<style scoped>
.trace-bar {
  transform-origin: left;
  animation-name: trace-grow;
  animation-timing-function: linear;
  animation-fill-mode: both;
}

.trace-label,
.trace-attributes {
  animation: trace-fade 240ms ease-out both;
}

.trace-idle .trace-bar,
.trace-idle .trace-label,
.trace-idle .trace-attributes {
  animation-play-state: paused;
}

@keyframes trace-grow {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}

@keyframes trace-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}

@media (prefers-reduced-motion: no-preference) {
  .call-row-enter-active,
  .call-row-move {
    transition: transform 450ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 450ms ease, background-color 1.2s ease;
  }

  .call-row-enter-from {
    opacity: 0;
    transform: translateY(-100%);
    background-color: var(--ui-bg-accented);
  }

  .call-row-leave-active {
    position: absolute;
    inset-inline: 0;
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .trace-bar,
  .trace-label,
  .trace-attributes {
    animation: none;
  }
}
</style>
