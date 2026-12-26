<script setup lang="ts">
interface PromptMode {
  id: 'string' | 'messages'
  label: string
  handlerLines: string[]
  messages: { role: 'user' | 'assistant', text: string }[]
  note: string
}

const modes: PromptMode[] = [
  {
    id: 'string',
    label: '返回字符串',
    handlerLines: [
      'return `Review this code',
      '  for ${focus}:\\n\\n${code}`',
    ],
    messages: [
      { role: 'user', text: 'Review this code for security:\nexport default defineEventHandler(...)' },
    ],
    note: '返回字符串会展开为一条用户消息。服务器本身不会调用模型。',
  },
  {
    id: 'messages',
    label: '多条消息',
    handlerLines: [
      'return {',
      '  messages: [assistantMsg, userMsg]',
      '}',
    ],
    messages: [
      { role: 'assistant', text: 'I will review correctness and point to concrete issues.' },
      { role: 'user', text: 'export default defineEventHandler(...)' },
    ],
    note: '返回 { messages } 可以同时预设助手的回复方式和用户输入，或嵌入资源。',
  },
]

const activeIndex = ref(0)
</script>

<template>
  <figure
    class="not-prose my-8 border border-default bg-default"
    aria-label="从斜杠命令到客户端对话消息的 MCP 提示词展开流程"
  >
    <div class="flex flex-wrap items-center justify-between gap-x-4 border-b border-default px-4">
      <div
        class="flex items-center gap-1"
        role="tablist"
        aria-label="提示词返回结构"
      >
        <button
          v-for="(mode, index) in modes"
          :key="mode.id"
          type="button"
          role="tab"
          :aria-selected="activeIndex === index"
          class="-mb-px cursor-pointer border-b-2 px-3 py-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
          :class="activeIndex === index
            ? 'border-primary text-highlighted'
            : 'border-transparent text-muted hover:text-highlighted'"
          @click="activeIndex = index"
        >
          {{ mode.label }}
        </button>
      </div>

      <span class="py-2 text-xs text-muted">
        服务器展开提示词 · 客户端运行模型
      </span>
    </div>

    <div
      class="relative hidden border-b border-default md:block"
      aria-hidden="true"
    >
      <div class="pointer-events-none absolute inset-x-0 -bottom-px h-px overflow-hidden">
        <div class="core-rail-beam h-full w-1/3" />
      </div>
      <div class="grid grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)_minmax(0,1.25fr)] divide-x divide-default">
        <div class="flex items-center gap-2 px-5 py-2">
          <span class="size-1.5 rounded-full bg-primary" />
          <span class="font-mono text-[11px] text-muted">01</span>
          <span class="text-xs font-medium text-default">选择提示词</span>
        </div>
        <div class="flex items-center gap-2 px-5 py-2">
          <span class="size-1.5 rounded-full bg-primary" />
          <span class="font-mono text-[11px] text-muted">02</span>
          <span class="text-xs font-medium text-default">处理程序返回</span>
        </div>
        <div class="flex items-center gap-2 bg-elevated/30 px-5 py-2">
          <span class="size-1.5 rounded-full bg-primary" />
          <span class="font-mono text-[11px] text-muted">03</span>
          <span class="text-xs font-medium text-default">客户端对话</span>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 divide-y divide-default md:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)_minmax(0,1.25fr)] md:divide-x md:divide-y-0">
      <div class="p-5">
        <div class="mb-2.5 text-xs font-medium text-default md:hidden">
          01 · 选择提示词
        </div>
        <div class="font-mono text-xs font-medium text-primary">
          /review-code
        </div>
        <div class="mt-2 font-mono text-[11px] leading-relaxed text-muted">
          prompts/get<br>
          focus: "security"
        </div>
      </div>

      <div class="p-5">
        <div class="mb-2.5 text-xs font-medium text-default md:hidden">
          02 · 处理程序返回
        </div>
        <div class="grid">
          <pre
            v-for="(mode, index) in modes"
            :key="index"
            class="col-start-1 row-start-1 m-0 whitespace-pre-wrap break-words font-mono text-xs leading-6 text-highlighted"
            :class="{ invisible: index !== activeIndex }"
            :aria-hidden="index !== activeIndex"
          ><code>{{ mode.handlerLines.join('\n') }}</code></pre>
        </div>
      </div>

      <div class="bg-elevated/30 p-5">
        <div class="mb-2.5 text-xs font-medium text-default md:hidden">
          03 · 客户端对话
        </div>
        <div class="grid">
          <div
            v-for="(mode, index) in modes"
            :key="index"
            class="col-start-1 row-start-1 space-y-2.5"
            :class="{ invisible: index !== activeIndex }"
            :aria-hidden="index !== activeIndex"
          >
            <div
              v-for="(message, idx) in mode.messages"
              :key="idx"
              class="border-l-2 pl-3 text-xs leading-relaxed"
              :class="message.role === 'assistant' ? 'border-primary' : 'border-muted'"
            >
              <div
                class="mb-0.5 font-mono text-[10px] uppercase tracking-wider"
                :class="message.role === 'assistant' ? 'text-primary' : 'text-muted'"
              >
                {{ message.role }}
              </div>
              <div class="whitespace-pre-line font-mono text-[11px] text-highlighted">
                {{ message.text }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <figcaption class="grid border-t border-default px-5 py-3 text-xs leading-relaxed text-muted">
      <span
        v-for="(mode, index) in modes"
        :key="index"
        class="col-start-1 row-start-1"
        :class="{ invisible: index !== activeIndex }"
        :aria-hidden="index !== activeIndex"
      >{{ mode.note }}</span>
    </figcaption>
  </figure>
</template>

<style scoped>
.core-rail-beam {
  background: linear-gradient(90deg, transparent, var(--ui-primary), transparent);
  opacity: 0.45;
  animation: core-rail 3s ease-in-out infinite;
}

@keyframes core-rail {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(350%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .core-rail-beam {
    animation: none;
    display: none;
  }
}
</style>
