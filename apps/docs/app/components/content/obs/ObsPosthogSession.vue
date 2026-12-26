<script setup lang="ts">
import { ref } from 'vue'

interface SessionEvent {
  id: string
  event: string
  at: string
  summary: string
  error?: boolean
  properties: [string, string][]
}

const events: SessionEvent[] = [
  {
    id: 'initialize',
    event: '$mcp_initialize',
    at: '0 ms',
    summary: '使用 2025 年版协议的客户端建立连接。数据将用于 MCP clients 洞察。',
    properties: [
      ['$mcp_client_name', 'claude-code'],
      ['$mcp_client_version', '2.1.0'],
      ['$mcp_protocol_version', '2025-06-18'],
      ['$mcp_server_name', 'shop'],
    ],
  },
  {
    id: 'list',
    event: '$mcp_tools_list',
    at: '40 ms',
    summary: '客户端列出工具。对照下方的调用，即可找出智能体能看到但从未调用的工具。',
    properties: [
      ['$mcp_listed_tool_names', 'search-orders, refund, send-feedback'],
      ['$mcp_duration_ms', '3'],
    ],
  },
  {
    id: 'call',
    event: '$mcp_tool_call',
    at: '1.2 s',
    summary: '一次工具调用结束。开启意图和模型采集后，事件还会说明智能体想做什么、使用的是哪个模型。',
    properties: [
      ['$mcp_tool_name', 'search-orders'],
      ['$mcp_is_error', 'false'],
      ['$mcp_duration_ms', '84'],
      ['$mcp_intent', 'Find the order the customer wants refunded'],
      ['$mcp_llm_model', 'claude-sonnet-5-5'],
    ],
  },
  {
    id: 'failed',
    event: '$mcp_tool_call',
    at: '3.4 s',
    summary: '下一次调用抛出了错误。事件记录错误类型和脱敏后的消息。',
    error: true,
    properties: [
      ['$mcp_tool_name', 'refund'],
      ['$mcp_is_error', 'true'],
      ['$mcp_error_type', 'Error'],
      ['$mcp_error_message', 'Refund window closed'],
    ],
  },
  {
    id: 'exception',
    event: '$exception',
    at: '3.4 s',
    summary: '同一次失败在脱敏后作为异常进入 PostHog 错误追踪，同时附带本次调用的会话、工具、服务器和客户端。',
    error: true,
    properties: [
      ['$exception_list[0].value', 'Refund window closed'],
      ['$mcp_tool_name', 'refund'],
      ['$mcp_client_name', 'claude-code'],
    ],
  },
  {
    id: 'feedback',
    event: '$mcp_feedback',
    at: '5.0 s',
    summary: '智能体报告自己未能完成的任务。missing 类型的报告会出现在 Missing capabilities 标签页。',
    properties: [
      ['$mcp_feedback_type', 'missing_capability'],
      ['$mcp_feedback_summary', 'No way to issue a partial refund'],
    ],
  },
]

const selectedId = ref('call')
</script>

<template>
  <figure
    class="my-6 border border-default bg-default not-prose"
    aria-label="一次智能体会话发送的 PostHog 事件"
  >
    <div class="flex items-center justify-between gap-2 border-b border-default bg-muted/40 px-4 py-2">
      <span class="font-mono text-xs font-medium text-highlighted">一次智能体会话</span>
      <span class="font-mono text-[11px] text-dimmed">选择事件</span>
    </div>

    <div class="grid gap-4 p-4 md:grid-cols-[minmax(0,14rem)_1fr]">
      <ol
        class="flex flex-col"
        role="tablist"
        aria-label="会话事件"
      >
        <li
          v-for="event in events"
          :key="event.id"
          class="relative"
        >
          <button
            type="button"
            role="tab"
            :aria-selected="selectedId === event.id"
            class="flex w-full items-center gap-2.5 border-l-2 px-3 py-1.5 text-left font-mono text-[11px] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
            :class="selectedId === event.id
              ? 'border-primary bg-primary/10 text-highlighted'
              : 'border-default text-muted hover:border-accented hover:text-default'"
            @click="selectedId = event.id"
          >
            <span
              class="size-1.5 shrink-0 rounded-full"
              :class="event.error ? 'bg-error' : 'bg-success'"
            />
            <span class="truncate">{{ event.event }}</span>
            <span class="ml-auto shrink-0 text-[10px] text-dimmed">{{ event.at }}</span>
          </button>
        </li>
      </ol>

      <div
        class="grid"
        role="tabpanel"
      >
        <div
          v-for="event in events"
          :key="event.id"
          class="col-start-1 row-start-1 flex flex-col gap-3"
          :class="{ invisible: event.id !== selectedId }"
          :aria-hidden="event.id !== selectedId"
        >
          <p class="text-xs leading-relaxed text-default">
            {{ event.summary }}
          </p>
          <dl class="border border-default bg-muted/30 p-2.5 font-mono text-[11px]">
            <div
              v-for="[key, value] in event.properties"
              :key="`${event.id}-${key}`"
              class="flex justify-between gap-3 py-0.5"
            >
              <dt class="text-dimmed">
                {{ key }}
              </dt>
              <dd
                class="truncate text-right"
                :class="key === '$mcp_is_error' && value === 'true' ? 'text-error' : 'text-highlighted'"
              >
                {{ value }}
              </dd>
            </div>
          </dl>
          <p class="font-mono text-[11px] text-dimmed">
            每条事件还包含 $session_id、服务器和客户端的名称与版本，以及协议版本。
          </p>
        </div>
      </div>
    </div>
  </figure>
</template>
