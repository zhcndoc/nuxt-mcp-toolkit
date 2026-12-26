<script setup lang="ts">
interface Gate {
  step: number
  title: string
  option: string
  question: string
  where: string
  onRefusal: string
  statusBadge: string
}

const gates: Gate[] = [
  {
    step: 1,
    title: '身份验证',
    option: 'oauth / auth',
    question: '调用方是否持有本服务器认可的有效凭据？',
    where: 'server/mcp/index.ts（或 nuxt.config.ts）',
    onRefusal: '401 Unauthorized，附带 WWW-Authenticate 质询',
    statusBadge: '401',
  },
  {
    step: 2,
    title: '服务器策略',
    option: 'authorize',
    question: '这位已验证的用户是否有权使用此服务器？',
    where: 'defineMcpServer({ oauth, authorize })',
    onRefusal: '403 Forbidden，不附带质询（客户端停止重试）',
    statusBadge: '403',
  },
  {
    step: 3,
    title: '定义作用域',
    option: 'scopes',
    question: '令牌是否授予访问此工具、资源或提示词的权限？',
    where: 'defineMcpTool / Resource / Prompt ({ scopes })',
    onRefusal: '403 insufficient_scope + JSON-RPC -32003（2025 年版协议中使用 200 响应流）',
    statusBadge: '-32003',
  },
  {
    step: 4,
    title: '服务所有权检查',
    option: '您的服务',
    question: '哪些记录属于该用户或租户？',
    where: 'server/services/* 中使用 event.context.oauth.sub',
    onRefusal: '筛选后的查询结果或应用错误',
    statusBadge: 'sub',
  },
]

const activeStep = ref(1)
</script>

<template>
  <figure
    role="figure"
    aria-label="MCP 请求依次经过四层访问控制，包括身份验证、服务器策略、定义作用域和服务所有权检查"
    class="not-prose my-6 border border-default bg-default"
  >
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-default bg-elevated/60 px-4 py-2.5">
      <div class="flex items-center gap-2 font-mono text-xs text-muted">
        <UIcon
          name="i-lucide-shield-check"
          class="size-3.5 text-primary"
        />
        <span>请求访问控制流程</span>
      </div>
      <span class="text-xs text-muted">选择一层，查看拒绝请求时的行为</span>
    </div>

    <!-- 4-gate pipeline -->
    <div class="p-4">
      <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <button
          v-for="gate in gates"
          :key="gate.step"
          type="button"
          :aria-pressed="activeStep === gate.step"
          class="relative text-left border p-3 transition-colors duration-200 motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
          :class="activeStep === gate.step
            ? 'border-primary bg-primary/10'
            : gate.step < activeStep
              ? 'border-emerald-500/35 bg-emerald-500/5'
              : 'border-default bg-muted/30 hover:border-accented'"
          @click="activeStep = gate.step"
        >
          <div class="flex items-center justify-between gap-2 mb-1.5">
            <span
              class="inline-flex size-5 items-center justify-center font-mono text-[11px] font-semibold"
              :class="activeStep === gate.step
                ? 'bg-primary text-white dark:text-zinc-950'
                : gate.step < activeStep
                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                  : 'bg-elevated text-muted border border-default'"
            >
              {{ gate.step }}
            </span>
            <span class="font-mono text-[10px] px-1.5 py-0.5 border border-default bg-default text-muted">
              {{ gate.statusBadge }}
            </span>
          </div>

          <div class="text-xs font-semibold text-highlighted">
            {{ gate.title }}
          </div>
          <div class="mt-0.5 font-mono text-[11px] text-muted">
            {{ gate.option }}
          </div>
        </button>
      </div>

      <!-- Detail panel for selected gate -->
      <div class="mt-3 border border-default bg-muted/30 p-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span class="grid min-w-0 flex-1 text-xs font-semibold text-highlighted">
            <span
              v-for="gate in gates"
              :key="gate.step"
              class="col-start-1 row-start-1"
              :class="{ invisible: gate.step !== activeStep }"
              :aria-hidden="gate.step !== activeStep"
            >{{ gate.step }}. {{ gate.title }} — {{ gate.question }}</span>
          </span>
          <div class="flex items-center gap-1">
            <button
              type="button"
              class="px-2 py-0.5 font-mono text-[11px] border border-default bg-default text-muted hover:text-highlighted disabled:opacity-35 cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-primary"
              :disabled="activeStep <= 1"
              aria-label="上一层"
              @click="activeStep--"
            >
              上一层
            </button>
            <button
              type="button"
              class="px-2 py-0.5 font-mono text-[11px] border border-default bg-default text-muted hover:text-highlighted disabled:opacity-35 cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-primary"
              :disabled="activeStep >= gates.length"
              aria-label="下一层"
              @click="activeStep++"
            >
              下一层
            </button>
          </div>
        </div>

        <dl class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div class="border border-default bg-default px-2.5 py-2">
            <dt class="font-mono text-[10px] uppercase tracking-wider text-muted">
              配置位置
            </dt>
            <dd class="grid mt-0.5 font-mono text-default">
              <span
                v-for="gate in gates"
                :key="gate.step"
                class="col-start-1 row-start-1"
                :class="{ invisible: gate.step !== activeStep }"
                :aria-hidden="gate.step !== activeStep"
              >{{ gate.where }}</span>
            </dd>
          </div>
          <div class="border border-default bg-default px-2.5 py-2">
            <dt class="font-mono text-[10px] uppercase tracking-wider text-muted">
              拒绝时
            </dt>
            <dd class="grid mt-0.5 text-default">
              <span
                v-for="gate in gates"
                :key="gate.step"
                class="col-start-1 row-start-1"
                :class="{ invisible: gate.step !== activeStep }"
                :aria-hidden="gate.step !== activeStep"
              >{{ gate.onRefusal }}</span>
            </dd>
          </div>
        </dl>
      </div>
    </div>

    <figcaption class="border-t border-default bg-elevated/40 px-4 py-2 text-xs text-muted">
      一旦某层拒绝请求，后续各层及工具处理程序都不会运行。
    </figcaption>
  </figure>
</template>
