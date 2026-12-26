<script setup lang="ts">
import { ref } from 'vue'

interface Entry {
  kind: 'tool' | 'resource' | 'prompt'
  name: string
  group?: string
  tags?: string[]
}

interface View {
  id: string
  label: string
  request: string
  status?: string
  shows: (entry: Entry) => boolean
  note: string
}

const entries: Entry[] = [
  { kind: 'tool', name: 'search', group: 'docs', tags: ['readonly'] },
  { kind: 'tool', name: 'get-page', group: 'docs', tags: ['readonly'] },
  { kind: 'tool', name: 'status', group: 'operations', tags: ['readonly', 'health'] },
  { kind: 'tool', name: 'reindex', group: 'operations' },
  { kind: 'resource', name: 'changelog' },
  { kind: 'prompt', name: 'summarize-page' },
]

const isTool = (entry: Entry) => entry.kind === 'tool'

const views: View[] = [
  {
    id: 'definitions',
    label: 'mcp.definitions',
    request: 'import { mcp } from \'@nuxtjs/mcp-toolkit/servers\'',
    shows: () => true,
    note: '普通 JSON 格式的完整目录清单。不会按用户或 X-MCP-Tools 筛选。',
  },
  {
    id: 'readonly',
    label: '按标签筛选',
    request: 'mcp.definitions.filter(d => d.tags?.includes(\'readonly\'))',
    shows: entry => entry.tags?.includes('readonly') ?? false,
    note: '分组和标签可以帮助您整理页面中的目录清单，不能限制访问。',
  },
  {
    id: 'header',
    label: 'X-MCP-Tools: search,get-page',
    request: 'X-MCP-Tools: search,get-page',
    status: '200',
    shows: entry => !isTool(entry) || ['search', 'get-page'].includes(entry.name),
    note: 'tools/list 仅返回指定的工具，资源和提示词不受影响。',
  },
  {
    id: 'empty',
    label: 'X-MCP-Tools:（空）',
    request: 'X-MCP-Tools:',
    status: '200',
    shows: entry => !isTool(entry),
    note: '空请求头表示空的允许列表，不会列出工具，资源和提示词不受影响。',
  },
  {
    id: 'unknown',
    label: 'X-MCP-Tools: search,deploy',
    request: 'X-MCP-Tools: search,deploy',
    status: '400',
    shows: () => false,
    note: '400 Unknown MCP tool: deploy。仅在来源检查和身份验证通过后发送。',
  },
]

const kindClass: Record<Entry['kind'], string> = {
  tool: 'text-highlighted',
  resource: 'text-info',
  prompt: 'text-warning',
}

const selectedId = ref('definitions')
</script>

<template>
  <figure
    class="my-6 border border-default bg-default not-prose"
    aria-label="各视图返回的目录条目，包括 definitions、标签筛选和 X-MCP-Tools 请求头"
  >
    <div class="flex items-center justify-between gap-2 border-b border-default bg-muted/40 px-4 py-2">
      <span class="font-mono text-xs font-medium text-highlighted">目录清单 → 各调用方看到的内容</span>
      <span class="font-mono text-[11px] text-dimmed">选择视图</span>
    </div>

    <div class="p-4">
      <div
        class="flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="视图"
      >
        <button
          v-for="view in views"
          :key="view.id"
          type="button"
          role="tab"
          :aria-selected="selectedId === view.id"
          class="border px-2.5 py-1 font-mono text-[11px] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
          :class="selectedId === view.id
            ? 'border-primary bg-primary/10 text-highlighted'
            : 'border-default bg-elevated/40 text-muted hover:border-accented'"
          @click="selectedId = view.id"
        >
          {{ view.label }}
        </button>
      </div>

      <div
        class="mt-3 grid"
        role="tabpanel"
      >
        <div
          v-for="view in views"
          :key="view.id"
          class="col-start-1 row-start-1 min-w-0"
          :class="{ invisible: view.id !== selectedId }"
          :aria-hidden="view.id !== selectedId"
        >
          <div class="flex items-center justify-between gap-2 border border-b-0 border-default bg-muted/30 px-3 py-1.5 font-mono text-[11px]">
            <span class="min-w-0 truncate text-muted">{{ view.request }}</span>
            <span
              v-if="view.status"
              :class="view.status === '200' ? 'text-success' : 'text-error'"
            >{{ view.status }}</span>
          </div>
          <ul class="border border-default">
            <li
              v-for="entry in entries"
              :key="entry.name"
              class="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 border-b border-default px-3 py-1.5 font-mono text-[11px] last:border-b-0 sm:grid-cols-[4.5rem_minmax(0,10rem)_minmax(0,1fr)]"
              :class="view.shows(entry) ? '' : 'opacity-35'"
            >
              <span :class="view.shows(entry) ? kindClass[entry.kind] : 'text-dimmed'">{{ entry.kind }}</span>
              <span
                class="truncate"
                :class="view.shows(entry) ? 'text-highlighted' : 'text-dimmed line-through'"
              >{{ entry.name }}</span>
              <span class="hidden truncate text-dimmed sm:block">
                {{ [entry.group, ...(entry.tags ?? [])].filter(Boolean).join(' · ') }}
              </span>
            </li>
          </ul>
          <p class="mt-3 text-xs leading-relaxed text-default">
            {{ view.note }}
          </p>
        </div>
      </div>
    </div>
  </figure>
</template>
