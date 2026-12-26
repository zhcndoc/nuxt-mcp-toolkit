<script setup lang="ts">
interface LifecycleCase {
  id: 'plain' | 'object' | 'schema' | 'thrown' | 'protocol'
  label: string
  handlerLines: { muted?: string, code: string }[]
  stageLabel: string
  wireStatus: string
  wireTone: 'primary' | 'amber' | 'red'
  wireLines: { text: string, accent?: 'primary' | 'amber' | 'red' | 'muted' }[]
  note: string
}

const cases: LifecycleCase[] = [
  {
    id: 'plain',
    label: '普通值',
    handlerLines: [
      { muted: '// no outputSchema', code: '' },
      { code: 'return \'pong\'' },
    ],
    stageLabel: '封装为文本块',
    wireStatus: 'CallToolResult',
    wireTone: 'primary',
    wireLines: [
      { text: '{', accent: 'muted' },
      { text: '  "content": [{', accent: 'primary' },
      { text: '    "type": "text",' },
      { text: '    "text": "pong"' },
      { text: '  }]', accent: 'primary' },
      { text: '}', accent: 'muted' },
    ],
    note: '未设置 outputSchema 时，字符串、数字、布尔值和数组都会转换为单个文本块。',
  },
  {
    id: 'object',
    label: '普通对象',
    handlerLines: [
      { muted: '// no outputSchema', code: '' },
      { code: 'return { id: \'A-19\', total: 42 }' },
    ],
    stageLabel: '生成结构化对象',
    wireStatus: 'structuredContent',
    wireTone: 'primary',
    wireLines: [
      { text: '{', accent: 'muted' },
      { text: '  "structuredContent": { "id": "A-19", "total": 42 },', accent: 'primary' },
      { text: '  "content": [{' },
      { text: '    "type": "text",' },
      { text: '    "text": "{\\"id\\":\\"A-19\\",\\"total\\":42}"' },
      { text: '  }]' },
      { text: '}', accent: 'muted' },
    ],
    note: '即使没有 outputSchema，普通对象也会作为 structuredContent 发送，并附上紧凑的 JSON 文本副本。',
  },
  {
    id: 'schema',
    label: 'outputSchema',
    handlerLines: [
      { muted: '// outputSchema: z.object({ quotient })', code: '' },
      { code: 'return { quotient: 5 }' },
    ],
    stageLabel: '验证模式',
    wireStatus: 'structuredContent',
    wireTone: 'primary',
    wireLines: [
      { text: '{', accent: 'muted' },
      { text: '  "structuredContent": { "quotient": 5 },', accent: 'primary' },
      { text: '  "content": [{' },
      { text: '    "type": "text",' },
      { text: '    "text": "{\\"quotient\\":5}"' },
      { text: '  }]' },
      { text: '}', accent: 'muted' },
    ],
    note: '设置 outputSchema 后，返回的对象会经过验证，放入 structuredContent，并附上 JSON 文本副本。',
  },
  {
    id: 'thrown',
    label: '抛出错误',
    handlerLines: [
      { code: 'throw createError({' },
      { code: '  status: 404,' },
      { code: '  message: \'Order not found\'' },
      { code: '})' },
    ],
    stageLabel: '捕获并转换为 isError',
    wireStatus: 'isError: true',
    wireTone: 'amber',
    wireLines: [
      { text: '{', accent: 'muted' },
      { text: '  "isError": true,', accent: 'amber' },
      { text: '  "content": [{' },
      { text: '    "type": "text",' },
      { text: '    "text": "[404] Order not found"' },
      { text: '  }]' },
      { text: '}', accent: 'muted' },
    ],
    note: 'H3 和 evlog 错误会变为带有原始消息的 isError 结果。其他抛出的错误变为 mcp.TOOL_FAILED，详情保留在服务器日志中。',
  },
  {
    id: 'protocol',
    label: '协议错误',
    handlerLines: [
      { code: 'defineMcpTool({' },
      { code: '  scopes: [\'admin\'],' },
      { code: '  handler: () => \'ok\',' },
      { code: '})' },
    ],
    stageLabel: '直接传递',
    wireStatus: 'JSON-RPC 错误',
    wireTone: 'red',
    wireLines: [
      { text: '{', accent: 'muted' },
      { text: '  "error": {', accent: 'red' },
      { text: '    "code": -32003,' },
      { text: '    "message": "The tool requires admin."' },
      { text: '  }', accent: 'red' },
      { text: '}', accent: 'muted' },
    ],
    note: '缺少作用域、未知工具以及未通过 outputSchema 验证的结果都会表现为 JSON-RPC 错误。',
  },
]

const activeIndex = ref(0)
const current = computed(() => cases[activeIndex.value]!)

const dotClass = computed(() => {
  if (current.value.wireTone === 'amber') return 'bg-amber-500'
  if (current.value.wireTone === 'red') return 'bg-red-500'
  return 'bg-primary'
})

const statusTextClass = computed(() => {
  if (current.value.wireTone === 'amber') return 'text-amber-600 dark:text-amber-400'
  if (current.value.wireTone === 'red') return 'text-red-600 dark:text-red-400'
  return 'text-primary'
})

function lineClass(accent?: 'primary' | 'amber' | 'red' | 'muted') {
  if (accent === 'primary') return 'text-primary'
  if (accent === 'amber') return 'text-amber-600 dark:text-amber-400'
  if (accent === 'red') return 'text-red-600 dark:text-red-400'
  if (accent === 'muted') return 'text-muted'
  return 'text-highlighted'
}
</script>

<template>
  <figure
    class="not-prose my-8 border border-default bg-default"
    aria-label="工具返回值和错误的规范化流程"
  >
    <div class="flex flex-wrap items-center justify-between gap-x-4 border-b border-default px-4">
      <div
        class="flex flex-wrap items-center gap-1"
        role="tablist"
        aria-label="工具结果场景"
      >
        <button
          v-for="(item, index) in cases"
          :key="item.id"
          type="button"
          role="tab"
          :aria-selected="activeIndex === index"
          class="-mb-px cursor-pointer border-b-2 px-3 py-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
          :class="activeIndex === index
            ? 'border-primary text-highlighted'
            : 'border-transparent text-muted hover:text-highlighted'"
          @click="activeIndex = index"
        >
          {{ item.label }}
        </button>
      </div>

      <div class="flex items-center gap-2 py-2 font-mono text-xs">
        <span
          class="size-1.5 rounded-full"
          :class="dotClass"
          aria-hidden="true"
        />
        <span :class="statusTextClass">{{ current.wireStatus }}</span>
      </div>
    </div>

    <div class="relative grid grid-cols-1 divide-y divide-default md:grid-cols-2 md:divide-x md:divide-y-0">
      <div class="flex flex-col justify-between p-5">
        <div>
          <div class="mb-3 flex items-center justify-between text-xs">
            <span class="font-medium text-default">处理程序</span>
            <span class="font-mono text-[11px] text-muted">{{ current.stageLabel }}</span>
          </div>
          <div class="grid">
            <pre
              v-for="(item, index) in cases"
              :key="item.id"
              class="col-start-1 row-start-1 m-0 font-mono text-xs leading-6"
              :class="{ invisible: index !== activeIndex }"
              :aria-hidden="index !== activeIndex"
            ><code><template
              v-for="(line, i) in item.handlerLines"
              :key="i"
            ><span
              v-if="line.muted"
              class="text-muted"
            >{{ line.muted }}</span><span
              v-else
              class="text-highlighted"
            >{{ line.code }}</span>{{ i < item.handlerLines.length - 1 ? '\n' : '' }}</template></code></pre>
          </div>
        </div>
      </div>

      <div
        class="pointer-events-none absolute left-1/2 top-1/2 z-10 hidden size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center border border-default bg-default md:flex"
        aria-hidden="true"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          :class="statusTextClass"
        >
          <path
            d="M3 7H11M8 4L11 7L8 10"
            stroke="currentColor"
            stroke-width="1.35"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </div>

      <div class="bg-elevated/30 p-5 md:pl-7">
        <div class="mb-3 flex items-center justify-between text-xs">
          <span class="font-medium text-default">协议响应</span>
          <span class="font-mono text-[11px] text-muted">JSON-RPC 2.0</span>
        </div>
        <div class="grid">
          <pre
            v-for="(item, index) in cases"
            :key="item.id"
            class="col-start-1 row-start-1 m-0 whitespace-pre-wrap break-words font-mono text-xs leading-6"
            :class="{ invisible: index !== activeIndex }"
            :aria-hidden="index !== activeIndex"
          ><code><template
            v-for="(line, i) in item.wireLines"
            :key="i"
          ><span :class="lineClass(line.accent)">{{ line.text }}</span>{{ i < item.wireLines.length - 1 ? '\n' : '' }}</template></code></pre>
        </div>
      </div>
    </div>

    <figcaption class="grid border-t border-default px-5 py-3 text-xs leading-relaxed text-muted">
      <span
        v-for="(item, index) in cases"
        :key="item.id"
        class="col-start-1 row-start-1"
        :class="{ invisible: index !== activeIndex }"
        :aria-hidden="index !== activeIndex"
      >{{ item.note }}</span>
    </figcaption>
  </figure>
</template>
