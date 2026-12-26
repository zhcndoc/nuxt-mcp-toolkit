<script setup lang="ts">
import { ref } from 'vue'

interface Capture {
  id: string
  argument: string
  option: string
  sent: string
  kept: string
  steps: string[]
  sinks: [string, string][]
}

const captures: Capture[] = [
  {
    id: 'intent',
    argument: 'context',
    option: 'intent: true',
    sent: '"Refund o_42 for jane@example.com"',
    kept: '"Refund o_42 for [REDACTED_EMAIL]"',
    steps: [
      '在输入模式验证参数前移除',
      '清除令牌、电子邮件地址、电话号码、IP 地址和卡号',
      '截断到 2,048 个字符',
    ],
    sinks: [
      ['OpenTelemetry', 'mcp.tool.intent'],
      ['evlog', 'mcp.tool.intent'],
      ['PostHog', '$mcp_intent'],
      ['观察器', 'operation.intent'],
    ],
  },
  {
    id: 'model',
    argument: 'llm_model',
    option: 'model: true',
    sent: '"claude-sonnet-5-5"',
    kept: '{ name: "claude-sonnet-5-5", source: "self_reported" }',
    steps: [
      '在输入模式验证参数前移除',
      '如果客户端通过 _meta 发送了模型，就用它替换此值',
      '脱敏并截断到 256 个字符，空白值和 unknown 会被丢弃',
    ],
    sinks: [
      ['OpenTelemetry', 'mcp.client.model'],
      ['evlog', 'mcp.client.model'],
      ['PostHog', '$mcp_llm_model'],
      ['观察器', 'operation.model'],
    ],
  },
]

const selectedId = ref('intent')
</script>

<template>
  <figure
    class="my-6 border border-default bg-default not-prose"
    aria-label="意图和模型参数在工具调用中的传递过程"
  >
    <div class="flex items-center justify-between gap-2 border-b border-default bg-muted/40 px-4 py-2">
      <span class="font-mono text-xs font-medium text-highlighted">tools/call refund</span>
      <span class="font-mono text-[11px] text-dimmed">选择参数</span>
    </div>

    <div class="p-4">
      <div
        class="flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="采集的参数"
      >
        <button
          v-for="capture in captures"
          :key="capture.id"
          type="button"
          role="tab"
          :aria-selected="selectedId === capture.id"
          class="border px-2.5 py-1 font-mono text-[11px] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
          :class="selectedId === capture.id
            ? 'border-primary bg-primary/10 text-highlighted'
            : 'border-default bg-elevated/40 text-muted hover:border-accented'"
          @click="selectedId = capture.id"
        >
          {{ capture.argument }} <span class="text-dimmed">· {{ capture.option }}</span>
        </button>
      </div>

      <div
        class="grid mt-3"
        role="tabpanel"
      >
        <div
          v-for="capture in captures"
          :key="capture.id"
          class="col-start-1 row-start-1 grid gap-3 md:grid-cols-3"
          :class="{ invisible: capture.id !== selectedId }"
          :aria-hidden="capture.id !== selectedId"
        >
          <div class="border border-default bg-muted/30 p-2.5 font-mono text-[11px]">
            <div class="text-dimmed">
              智能体发送
            </div>
            <div class="mt-1.5 break-words text-default">
              {
            </div>
            <div class="break-words pl-3 text-dimmed">
              orderId: "o_42",
            </div>
            <div class="break-words pl-3 text-highlighted">
              {{ capture.argument }}: {{ capture.sent }}
            </div>
            <div class="text-default">
              }
            </div>
          </div>

          <ol class="flex flex-col gap-1.5 border border-default p-2.5 text-xs">
            <li class="font-mono text-[11px] text-dimmed">
              工具包
            </li>
            <li
              v-for="(step, index) in capture.steps"
              :key="`${capture.id}-${index}`"
              class="flex gap-2 leading-relaxed text-default"
            >
              <span class="font-mono text-[11px] text-dimmed">{{ index + 1 }}</span>
              {{ step }}
            </li>
            <li class="mt-1 break-words font-mono text-[11px] text-highlighted">
              {{ capture.kept }}
            </li>
          </ol>

          <dl class="border border-default bg-muted/30 p-2.5 font-mono text-[11px]">
            <div class="text-dimmed">
              记录为
            </div>
            <div
              v-for="[sink, field] in capture.sinks"
              :key="`${capture.id}-${sink}`"
              class="mt-1.5 flex justify-between gap-3"
            >
              <dt class="text-dimmed">
                {{ sink }}
              </dt>
              <dd class="truncate text-highlighted">
                {{ field }}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <p class="mt-3 text-xs leading-relaxed text-default">
        处理程序只收到 <code class="font-mono text-[11px]">{ orderId: "o_42" }</code> ，因此严格模式仍会接受该调用。
      </p>
    </div>
  </figure>
</template>
