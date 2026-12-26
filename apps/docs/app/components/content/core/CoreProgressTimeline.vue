<script setup lang="ts">
import { ref } from 'vue'

interface Step {
  at: string
  label: string
  detail: string
  tone: 'muted' | 'success' | 'error' | 'dimmed'
}

interface Scenario {
  id: string
  label: string
  steps: Step[]
}

const rows = (count: number): Step[] => Array.from({ length: count }, (_, index) => ({
  at: `第 ${index + 1} 行`,
  label: 'notifications/progress',
  detail: `{ progress: ${index + 1}, total: 4, message: 'Imported ${index + 1} of 4' }`,
  tone: 'muted' as const,
}))

const scenarios: Scenario[] = [
  {
    id: 'complete',
    label: '导入完成',
    steps: [
      ...rows(4),
      { at: '结束', label: '结果', detail: '{ imported: 4 }', tone: 'success' },
    ],
  },
  {
    id: 'cancel',
    label: '客户端取消',
    steps: [
      ...rows(2),
      { at: '第 3 行', label: '流已关闭', detail: '用户停止了调用，signal.aborted 现为 true', tone: 'error' },
      { at: '第 3 行', label: 'importRow(row, { signal })', detail: '以 AbortError 拒绝', tone: 'error' },
      { at: '结束', label: '无结果', detail: '错误向上传播，已无人等待结果', tone: 'dimmed' },
    ],
  },
  {
    id: 'token',
    label: '无进度令牌',
    steps: [
      { at: '第 1 行', label: 'progress(1, 4, …)', detail: '不执行操作，请求未携带 progressToken', tone: 'dimmed' },
      { at: '第 2 行', label: 'progress(2, 4, …)', detail: '不执行操作', tone: 'dimmed' },
      { at: '第 3 行', label: 'progress(3, 4, …)', detail: '不执行操作', tone: 'dimmed' },
      { at: '第 4 行', label: 'progress(4, 4, …)', detail: '不执行操作', tone: 'dimmed' },
      { at: '结束', label: '结果', detail: '{ imported: 4 }', tone: 'success' },
    ],
  },
]

const toneClass: Record<Step['tone'], string> = {
  muted: 'text-highlighted',
  success: 'text-success',
  error: 'text-error',
  dimmed: 'text-dimmed',
}

const selectedId = ref('complete')
</script>

<template>
  <figure
    class="my-6 border border-default bg-default not-prose"
    aria-label="工具导入四行数据时客户端收到的内容，包括进度、取消或缺少进度令牌的情况"
  >
    <div class="flex items-center justify-between gap-2 border-b border-default bg-muted/40 px-4 py-2">
      <span class="font-mono text-xs font-medium text-highlighted">tools/call import-rows，4 行</span>
      <span class="font-mono text-[11px] text-dimmed">选择一种情况</span>
    </div>

    <div class="p-4">
      <div
        class="flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="场景"
      >
        <button
          v-for="scenario in scenarios"
          :key="scenario.id"
          type="button"
          role="tab"
          :aria-selected="selectedId === scenario.id"
          class="border px-2.5 py-1 font-mono text-[11px] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
          :class="selectedId === scenario.id
            ? 'border-primary bg-primary/10 text-highlighted'
            : 'border-default bg-elevated/40 text-muted hover:border-accented'"
          @click="selectedId = scenario.id"
        >
          {{ scenario.label }}
        </button>
      </div>

      <div
        class="mt-3 grid"
        role="tabpanel"
      >
        <ol
          v-for="scenario in scenarios"
          :key="scenario.id"
          class="col-start-1 row-start-1 min-w-0 border border-default"
          :class="{ invisible: scenario.id !== selectedId }"
          :aria-hidden="scenario.id !== selectedId"
        >
          <li
            v-for="(step, index) in scenario.steps"
            :key="index"
            class="grid gap-x-3 border-b border-default px-3 py-1.5 font-mono text-[11px] last:border-b-0 sm:grid-cols-[3.5rem_minmax(0,14rem)_minmax(0,1fr)]"
          >
            <span class="text-dimmed">{{ step.at }}</span>
            <span :class="toneClass[step.tone]">{{ step.label }}</span>
            <span class="break-words text-muted">{{ step.detail }}</span>
          </li>
        </ol>
      </div>
    </div>
  </figure>
</template>
