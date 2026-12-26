<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

interface ElicitationStep {
  id: string
  badge: string
  label: string
  direction: 'client-to-server' | 'client-local' | 'server-to-client'
  payload: string
  serverState: string
  clientState: string
  summary: string
}

const steps: ElicitationStep[] = [
  {
    id: 'round-1',
    badge: '01',
    label: '首次调用',
    direction: 'client-to-server',
    payload: 'tools/call { name: "welcome", arguments: {} }',
    clientState: '发起调用时不传可选的 name 参数',
    serverState: '从头运行处理程序 → 缺少 name → 返回 inputRequired 和可选的已封装 requestState',
    summary: '处理程序立即返回并退出。服务器上没有等待中的任务，也无需为此占用内存。',
  },
  {
    id: 'prompt-user',
    badge: '02',
    label: '用户作答',
    direction: 'client-local',
    payload: '客户端表单 → { action: "accept", content: { name: "Ada" } }',
    clientState: '渲染根据模式生成的表单（或打开 URL），收集用户的回答',
    serverState: '空闲，两轮之间不保存状态',
    summary: 'MCP 客户端负责界面交互。用户可以接受、拒绝或取消。',
  },
  {
    id: 'round-2',
    badge: '03',
    label: '从头重试',
    direction: 'client-to-server',
    payload: 'tools/call + inputResponses（可附带回传的 requestState）',
    clientState: '附上回答，重试相同的工具调用',
    serverState: '从头运行处理程序 → 验证 getElicitedContent() → 返回 "Hello Ada!"',
    summary: '处理程序从第 1 行重新运行，先检查回答，再返回最终的工具结果。',
  },
]

const activeIndex = ref(0)
const isPlaying = ref(false)
let timer: ReturnType<typeof setInterval> | undefined

const activeStep = computed(() => steps[activeIndex.value] ?? steps[0]!)

function stopAutoPlay() {
  if (timer) {
    clearInterval(timer)
    timer = undefined
  }
  isPlaying.value = false
}

function startAutoPlay() {
  stopAutoPlay()
  isPlaying.value = true
  timer = setInterval(() => {
    activeIndex.value = (activeIndex.value + 1) % steps.length
  }, 3600)
}

function togglePlay() {
  if (isPlaying.value) stopAutoPlay()
  else startAutoPlay()
}

function selectStep(index: number) {
  stopAutoPlay()
  activeIndex.value = index
}

onMounted(() => {
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    startAutoPlay()
  }
})

onBeforeUnmount(() => {
  stopAutoPlay()
})
</script>

<template>
  <figure
    class="my-6 border border-default bg-default not-prose"
    aria-label="无状态的多轮用户输入流程"
  >
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-default bg-muted/40 px-4 py-2.5">
      <div
        class="flex flex-wrap items-center gap-1"
        role="tablist"
        aria-label="请求用户输入的各轮步骤"
      >
        <button
          v-for="(step, index) in steps"
          :key="step.id"
          type="button"
          role="tab"
          :aria-selected="activeIndex === index"
          class="inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-xs transition-colors focus-visible:outline-2 focus-visible:outline-primary"
          :class="activeIndex === index
            ? 'border-primary bg-primary/10 text-highlighted'
            : 'border-transparent text-muted hover:border-default hover:text-default'"
          @click="selectStep(index)"
        >
          <span :class="activeIndex === index ? 'text-primary' : 'text-dimmed'">{{ step.badge }}</span>
          <span>{{ step.label }}</span>
        </button>
      </div>

      <button
        type="button"
        class="inline-flex items-center gap-1.5 border border-default bg-default px-2.5 py-1 font-mono text-[11px] text-muted transition-colors hover:text-highlighted focus-visible:outline-2 focus-visible:outline-primary"
        :aria-pressed="isPlaying"
        @click="togglePlay"
      >
        <UIcon
          :name="isPlaying ? 'i-lucide-pause' : 'i-lucide-play'"
          class="size-3"
        />
        <span>{{ isPlaying ? '暂停' : '自动播放' }}</span>
      </button>
    </div>

    <div class="grid gap-4 p-4 sm:grid-cols-[1fr_auto_1fr] sm:items-stretch">
      <div
        class="flex flex-col justify-between border p-3.5 transition-colors"
        :class="activeStep.direction === 'client-local'
          ? 'border-primary bg-primary/5'
          : 'border-default bg-elevated/40'"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-highlighted">
            <UIcon
              name="i-lucide-laptop"
              class="size-3.5 text-primary"
            />
            MCP 客户端
          </span>
          <span class="font-mono text-[10px] uppercase tracking-wider text-dimmed">
            {{ activeStep.direction === 'client-local' ? '等待用户输入' : '调用方' }}
          </span>
        </div>
        <p class="grid mt-2.5 text-xs leading-relaxed text-default">
          <span
            v-for="(step, index) in steps"
            :key="index"
            class="col-start-1 row-start-1"
            :class="{ invisible: index !== activeIndex }"
            :aria-hidden="index !== activeIndex"
          >{{ step.clientState }}</span>
        </p>
      </div>

      <div class="flex flex-col items-center justify-center gap-1.5 py-1 sm:w-44">
        <div class="grid w-full border border-default bg-muted/50 px-2.5 py-1.5 text-center font-mono text-[11px] leading-snug text-highlighted">
          <span
            v-for="(step, index) in steps"
            :key="index"
            class="col-start-1 row-start-1"
            :class="{ invisible: index !== activeIndex }"
            :aria-hidden="index !== activeIndex"
          >{{ step.payload }}</span>
        </div>

        <div
          class="relative flex h-5 w-full items-center justify-center"
          aria-hidden="true"
        >
          <template v-if="activeStep.direction === 'client-local'">
            <span class="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-dimmed">
              <UIcon
                name="i-lucide-user"
                class="size-3 text-primary"
              />
              无服务器请求
            </span>
          </template>
          <template v-else>
            <div class="relative h-px w-full bg-accented">
              <span
                class="adv-elicit-pulse absolute top-1/2 -translate-y-1/2 size-2 rounded-full bg-primary"
                :class="activeIndex === 0 ? 'adv-pulse-roundtrip' : 'adv-pulse-forward'"
              />
            </div>
            <UIcon
              name="i-lucide-chevron-right"
              class="size-3.5 shrink-0 text-primary -ml-1.5"
            />
          </template>
        </div>
      </div>

      <div
        class="flex flex-col justify-between border p-3.5 transition-colors"
        :class="activeStep.direction === 'client-local'
          ? 'border-dashed border-default bg-muted/20 opacity-75'
          : 'border-primary/60 bg-primary/5'"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-highlighted">
            <UIcon
              name="i-lucide-server"
              class="size-3.5 text-primary"
            />
            Nuxt 处理程序
          </span>
          <span class="font-mono text-[10px] uppercase tracking-wider text-dimmed">
            {{ activeStep.direction === 'client-local' ? '空闲' : '无状态' }}
          </span>
        </div>
        <p class="grid mt-2.5 text-xs leading-relaxed text-default">
          <span
            v-for="(step, index) in steps"
            :key="index"
            class="col-start-1 row-start-1"
            :class="{ invisible: index !== activeIndex }"
            :aria-hidden="index !== activeIndex"
          >{{ step.serverState }}</span>
        </p>
      </div>
    </div>

    <figcaption class="grid border-t border-default bg-muted/30 px-4 py-2.5 text-xs text-muted">
      <span
        v-for="(step, index) in steps"
        :key="index"
        class="col-start-1 row-start-1"
        :class="{ invisible: index !== activeIndex }"
        :aria-hidden="index !== activeIndex"
      >
        <span class="font-mono text-primary mr-1.5">{{ step.badge }}</span>
        {{ step.summary }}
      </span>
    </figcaption>
  </figure>
</template>

<style scoped>
@keyframes adv-flow-forward {
  0% {
    left: 0;
    opacity: 0;
  }
  15% {
    opacity: 1;
  }
  85% {
    opacity: 1;
  }
  100% {
    left: calc(100% - 0.5rem);
    opacity: 0;
  }
}

@keyframes adv-flow-roundtrip {
  0% {
    left: 0;
    opacity: 0.2;
  }
  45% {
    left: calc(100% - 0.5rem);
    opacity: 1;
  }
  55% {
    left: calc(100% - 0.5rem);
    opacity: 1;
  }
  100% {
    left: 0;
    opacity: 0.2;
  }
}

.adv-pulse-forward {
  animation: adv-flow-forward 1.8s ease-in-out infinite;
}

.adv-pulse-roundtrip {
  animation: adv-flow-roundtrip 2.4s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  .adv-elicit-pulse {
    animation: none !important;
    left: calc(50% - 0.25rem);
    opacity: 1;
  }
}
</style>
