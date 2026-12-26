<script setup lang="ts">
import { ref } from 'vue'

interface Destination {
  id: string
  label: string
  icon: string
  to: string
  summary: string
  records: [string, string][]
}

const destinations: Destination[] = [
  {
    id: 'otel',
    label: 'OpenTelemetry',
    icon: 'i-lucide-chart-no-axes-gantt',
    to: '/1.x/observability/opentelemetry',
    summary: 'HTTP 请求 span 内包含一个对应 MCP 消息的服务端 span，该 span 标记为失败并携带异常。',
    records: [
      ['span', 'tools/call refund'],
      ['status', 'ERROR'],
      ['exception', 'Refund window closed'],
      ['gen_ai.tool.name', 'refund'],
      ['mcp.tool.intent', 'Refund order o_42 for the customer'],
    ],
  },
  {
    id: 'vercel',
    label: 'Vercel',
    icon: 'i-simple-icons-vercel',
    to: '/1.x/observability/vercel',
    summary: 'Observability 下的 MCP 视图读取同一个 span，并按其 vercel.rpc 属性分组。',
    records: [
      ['vercel.rpc.outcome', 'execution_failure'],
      ['vercel.rpc.client.name', 'claude-code'],
      ['vercel.rpc.route', 'mcp'],
      ['vercel.rpc.auth.outcome', 'authorized'],
    ],
  },
  {
    id: 'evlog',
    label: 'evlog',
    icon: 'i-lucide-scroll-text',
    to: '/1.x/observability/evlog',
    summary: '请求的宽事件中包含 MCP 字段，以及工具通过 useLogger(event) 设置的字段。',
    records: [
      ['level', 'error'],
      ['mcp.operation.outcome', 'error'],
      ['mcp.operation.duration_ms', '37'],
      ['gen_ai.tool.name', 'refund'],
      ['error.why', 'Order older than 30 days'],
    ],
  },
  {
    id: 'posthog',
    label: 'PostHog',
    icon: 'i-simple-icons-posthog',
    to: '/1.x/observability/posthog',
    summary: '一条用于分析视图的 $mcp_tool_call 事件，以及一条用于错误追踪的 $exception 事件。',
    records: [
      ['event', '$mcp_tool_call'],
      ['$mcp_tool_name', 'refund'],
      ['$mcp_is_error', 'true'],
      ['$mcp_intent', 'Refund order o_42 for the customer'],
      ['event', '$exception'],
    ],
  },
  {
    id: 'hooks',
    label: '钩子与观察器',
    icon: 'i-lucide-radio-tower',
    to: '/1.x/observability/hooks-observers',
    summary: '服务器插件或观察器接收操作及其结束事件，其中包含原始错误。',
    records: [
      ['hook', 'mcp:operation:end'],
      ['operation.name', 'refund'],
      ['end.outcome', 'error'],
      ['end.error', 'Refund window closed'],
      ['hook', 'mcp:tool:called'],
    ],
  },
]

const selectedId = ref('otel')
</script>

<template>
  <figure
    class="my-6 border border-default bg-default not-prose"
    aria-label="对于同一次工具调用，各观测目标收到的内容"
  >
    <div class="flex items-center justify-between gap-2 border-b border-default bg-muted/40 px-4 py-2">
      <span class="font-mono text-xs font-medium text-highlighted">一次调用，五个目标</span>
      <span class="font-mono text-[11px] text-dimmed">选择目标</span>
    </div>

    <div class="grid gap-4 p-4 md:grid-cols-[minmax(0,15rem)_1fr]">
      <div class="flex flex-col gap-3">
        <div class="border border-default bg-muted/30 p-3 font-mono text-[11px]">
          <div class="text-dimmed">
            claude-code → POST /mcp
          </div>
          <div class="mt-1 font-medium text-highlighted">
            tools/call refund
          </div>
          <div class="mt-1 text-default">
            { orderId: "o_42" }
          </div>
          <div class="mt-2 flex items-center gap-1.5 text-error">
            <span class="size-1.5 rounded-full bg-error" />
            抛出 "Refund window closed" 错误
          </div>
        </div>

        <div
          class="flex flex-col"
          role="tablist"
          aria-label="接收目标"
        >
          <button
            v-for="destination in destinations"
            :key="destination.id"
            type="button"
            role="tab"
            :aria-selected="selectedId === destination.id"
            class="flex items-center gap-2 border-l-2 px-3 py-1.5 text-left font-mono text-[11px] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
            :class="selectedId === destination.id
              ? 'border-primary bg-primary/10 text-highlighted'
              : 'border-default text-muted hover:border-accented hover:text-default'"
            @click="selectedId = destination.id"
          >
            <UIcon
              :name="destination.icon"
              class="size-3.5 shrink-0"
            />
            {{ destination.label }}
          </button>
        </div>
      </div>

      <div
        class="grid"
        role="tabpanel"
      >
        <div
          v-for="destination in destinations"
          :key="destination.id"
          class="col-start-1 row-start-1 flex flex-col gap-3"
          :class="{ invisible: destination.id !== selectedId }"
          :aria-hidden="destination.id !== selectedId"
        >
          <p class="text-xs leading-relaxed text-default">
            {{ destination.summary }}
          </p>
          <dl class="border border-default bg-muted/30 p-2.5 font-mono text-[11px]">
            <div
              v-for="([key, value], index) in destination.records"
              :key="`${destination.id}-${index}`"
              class="flex justify-between gap-3 py-0.5"
              :class="{ 'mt-1.5 border-t border-default pt-2': index > 0 && (key === 'event' || key === 'hook') }"
            >
              <dt class="text-dimmed">
                {{ key }}
              </dt>
              <dd
                class="truncate text-right"
                :class="value === 'error' || value === 'ERROR' || value === 'execution_failure' || value === 'true' ? 'text-error' : 'text-highlighted'"
              >
                {{ value }}
              </dd>
            </div>
          </dl>
          <NuxtLink
            :to="destination.to"
            class="self-start font-mono text-[11px] text-primary hover:underline"
          >
            {{ destination.label }} →
          </NuxtLink>
        </div>
      </div>
    </div>
  </figure>
</template>
