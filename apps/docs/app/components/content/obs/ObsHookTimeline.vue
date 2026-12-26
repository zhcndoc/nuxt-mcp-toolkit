<script setup lang="ts">
import { ref } from 'vue'

interface Fired {
  hook: string
  payload: string
  /** Fires only on some requests with this outcome. */
  note?: string
  tone?: 'error' | 'warning'
}

interface Scenario {
  id: string
  label: string
  tone: 'success' | 'error' | 'warning' | 'muted'
  summary: string
  hooks: Fired[]
}

const auth: Fired = { hook: 'mcp:auth', payload: 'stage: authenticate · outcome: granted', note: '在启用了身份验证的服务器上' }

const scenarios: Scenario[] = [
  {
    id: 'success',
    label: 'success',
    tone: 'success',
    summary: '处理程序返回了结果。',
    hooks: [
      { hook: 'mcp:request', payload: 'server, method, startedAt' },
      auth,
      { hook: 'mcp:operation', payload: 'kind: tool · name: search-orders' },
      { hook: 'mcp:operation:end', payload: 'outcome: success · durationMs: 84' },
      { hook: 'mcp:tool:called', payload: 'name, result, durationMs' },
      { hook: 'mcp:request:end', payload: 'status: 200 · durationMs: 91' },
    ],
  },
  {
    id: 'tool_error',
    label: 'tool_error',
    tone: 'error',
    summary: '工具返回了 isError 结果，表示它已自行处理该失败。',
    hooks: [
      { hook: 'mcp:request', payload: 'server, method, startedAt' },
      auth,
      { hook: 'mcp:operation', payload: 'kind: tool · name: refund' },
      { hook: 'mcp:operation:end', payload: 'outcome: tool_error · result', tone: 'error' },
      { hook: 'mcp:tool:called', payload: 'name, result (isError), durationMs' },
      { hook: 'mcp:request:end', payload: 'status: 200' },
    ],
  },
  {
    id: 'error',
    label: 'error',
    tone: 'error',
    summary: '处理程序抛出了错误。客户端收到 isError 结果，end.error 保留原始值。',
    hooks: [
      { hook: 'mcp:request', payload: 'server, method, startedAt' },
      auth,
      { hook: 'mcp:operation', payload: 'kind: tool · name: refund' },
      { hook: 'mcp:operation:end', payload: 'outcome: error · error: Error(\'Refund window closed\')', tone: 'error' },
      { hook: 'mcp:tool:called', payload: 'name, result (isError), durationMs' },
      { hook: 'mcp:request:end', payload: 'status: 200' },
    ],
  },
  {
    id: 'refused',
    label: 'refused',
    tone: 'warning',
    summary: '令牌缺少工具声明的作用域。作用域检查的决策在操作结束前传到了 mcp:auth，工具没有返回结果。',
    hooks: [
      { hook: 'mcp:request', payload: 'server, method, startedAt' },
      auth,
      { hook: 'mcp:operation', payload: 'kind: tool · name: ban-user' },
      { hook: 'mcp:auth', payload: 'stage: scope · outcome: denied · missing: [admin]', tone: 'warning' },
      { hook: 'mcp:operation:end', payload: 'outcome: refused · code: -32003', tone: 'warning' },
      { hook: 'mcp:request:end', payload: 'status: 403（旧版请求中为 200）' },
    ],
  },
  {
    id: 'input_required',
    label: 'input_required',
    tone: 'success',
    summary: '工具要求客户端提供更多输入。下一轮是一个有独立操作的新请求。',
    hooks: [
      { hook: 'mcp:request', payload: 'server, method, startedAt' },
      auth,
      { hook: 'mcp:operation', payload: 'kind: tool · name: refund' },
      { hook: 'mcp:operation:end', payload: 'outcome: input_required · result' },
      { hook: 'mcp:tool:called', payload: 'name, result（需要输入）, durationMs' },
      { hook: 'mcp:request:end', payload: 'status: 200' },
    ],
  },
  {
    id: 'cancelled',
    label: 'cancelled',
    tone: 'muted',
    summary: '处理程序运行期间，客户端断开了连接或取消了请求。',
    hooks: [
      { hook: 'mcp:request', payload: 'server, method, startedAt' },
      auth,
      { hook: 'mcp:operation', payload: 'kind: tool · name: export-orders' },
      { hook: 'mcp:operation:end', payload: 'outcome: cancelled' },
      { hook: 'mcp:tool:called', payload: 'name, result, durationMs', note: '仅当处理程序仍然返回了结果时' },
      { hook: 'mcp:request:end', payload: 'status, durationMs' },
    ],
  },
  {
    id: 'unauthenticated',
    label: '401',
    tone: 'muted',
    summary: '请求未通过身份验证，因此没有运行任何定义，也没有触发操作钩子。',
    hooks: [
      { hook: 'mcp:request', payload: 'server, method, startedAt' },
      { hook: 'mcp:auth', payload: 'stage: authenticate · outcome: denied · reason: expired', tone: 'warning' },
      { hook: 'mcp:request:end', payload: 'status: 401 · rejected: unauthenticated', tone: 'warning' },
    ],
  },
]

const toneDot = { success: 'bg-success', error: 'bg-error', warning: 'bg-warning', muted: 'bg-accented' }

const selectedId = ref('success')
</script>

<template>
  <figure
    class="my-6 border border-default bg-default not-prose"
    aria-label="各种操作结果会按什么顺序触发哪些运行时钩子"
  >
    <div class="flex items-center justify-between gap-2 border-b border-default bg-muted/40 px-4 py-2">
      <span class="font-mono text-xs font-medium text-highlighted">一次 tools/call 触发的钩子</span>
      <span class="font-mono text-[11px] text-dimmed">选择一种结果</span>
    </div>

    <div class="p-4">
      <div
        class="flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="操作结果"
      >
        <button
          v-for="scenario in scenarios"
          :key="scenario.id"
          type="button"
          role="tab"
          :aria-selected="selectedId === scenario.id"
          class="flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
          :class="selectedId === scenario.id
            ? 'border-primary bg-primary/10 text-highlighted'
            : 'border-default bg-elevated/40 text-muted hover:border-accented'"
          @click="selectedId = scenario.id"
        >
          <span
            class="size-1.5 rounded-full"
            :class="toneDot[scenario.tone]"
          />
          {{ scenario.label }}
        </button>
      </div>

      <div
        class="grid mt-3"
        role="tabpanel"
      >
        <div
          v-for="scenario in scenarios"
          :key="scenario.id"
          class="col-start-1 row-start-1"
          :class="{ invisible: scenario.id !== selectedId }"
          :aria-hidden="scenario.id !== selectedId"
        >
          <ol class="border border-default">
            <li
              v-for="(fired, index) in scenario.hooks"
              :key="`${scenario.id}-${index}`"
              class="grid grid-cols-[1.5rem_minmax(0,10rem)_1fr] items-baseline gap-3 border-b border-default px-3 py-2 last:border-b-0 max-sm:grid-cols-[1.5rem_1fr]"
              :class="{ 'hook-row': scenario.id === selectedId }"
              :style="{ animationDelay: `${index * 70}ms` }"
            >
              <span class="font-mono text-[11px] text-dimmed">{{ index + 1 }}</span>
              <span class="font-mono text-[11px] font-medium text-highlighted">{{ fired.hook }}</span>
              <span
                class="font-mono text-[11px] max-sm:col-start-2"
                :class="fired.tone === 'error' ? 'text-error' : fired.tone === 'warning' ? 'text-warning' : 'text-muted'"
              >
                {{ fired.payload }}
                <span
                  v-if="fired.note"
                  class="text-dimmed"
                >· {{ fired.note }}</span>
              </span>
            </li>
          </ol>
          <p class="mt-3 text-xs leading-relaxed text-default">
            {{ scenario.summary }}
          </p>
        </div>
      </div>
    </div>
  </figure>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .hook-row {
    animation: hook-in 300ms ease-out both;
  }
}

@keyframes hook-in {
  from {
    opacity: 0;
    transform: translateY(-2px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
</style>
