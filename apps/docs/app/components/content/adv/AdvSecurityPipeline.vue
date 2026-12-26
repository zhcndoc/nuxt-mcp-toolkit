<script setup lang="ts">
import { ref } from 'vue'

interface SecurityGate {
  id: string
  order: string
  name: string
  rejectCode: string
  defaultBehavior: string
  detail: string
}

const gates: SecurityGate[] = [
  {
    id: 'origin',
    order: '01',
    name: 'Origin',
    rejectCode: '403',
    defaultBehavior: '仅环回地址，允许不带 Origin',
    detail: '在身份验证前检查浏览器的 Origin 请求头。接受不带 Origin 的请求（标准 MCP 客户端）以及同源的环回地址页面（localhost、127.0.0.1、[::1]），防止 DNS 重绑定。',
  },
  {
    id: 'auth',
    order: '02',
    name: '身份验证与授权',
    rejectCode: '401 / 403',
    defaultBehavior: 'Bearer / OAuth JWT + authorize()',
    detail: '验证令牌并填充 event.context.oauth，然后运行 authorize(identity, event)。令牌缺失或无效时返回 401 和 RFC 9728 元数据，用户无权访问时返回 403。',
  },
  {
    id: 'tools-header',
    order: '03',
    name: 'X-MCP-Tools',
    rejectCode: '400',
    defaultBehavior: '可选的工具允许列表',
    detail: '仅在来源检查和身份验证通过后运行，避免未通过身份验证的调用方探测工具名称。未知的工具名会返回 HTTP 400。',
  },
  {
    id: 'limits',
    order: '04',
    name: '请求限制',
    rejectCode: '413 / 415',
    defaultBehavior: '4 MiB · JSON · 每批 50 项',
    detail: '检查 POST 的 Content-Type（400/415/422）、maxBodySize（4 MiB，超出时无需读完整个请求体就返回 413）和旧版 JSON-RPC 的 maxBatchSize（50）。',
  },
  {
    id: 'scopes',
    order: '05',
    name: '作用域',
    rejectCode: '-32003',
    defaultBehavior: '按定义检查，失败时拒绝（HTTP 403 / -32003）',
    detail: '对照 event.context.oauth 检查工具、资源或提示词声明的作用域。新版请求未通过时返回 HTTP 403 insufficient_scope 和 JSON-RPC -32003。',
  },
  {
    id: 'handler',
    order: '06',
    name: '处理程序',
    rejectCode: 'isError',
    defaultBehavior: '验证输入和输出',
    detail: '验证 inputSchema，使用已验证的 event.context.oauth 运行处理程序，将抛出的错误转为 isError 结果，并验证 outputSchema。',
  },
]

const selectedId = ref<string>('origin')
</script>

<template>
  <figure
    class="my-6 border border-default bg-default not-prose"
    aria-label="MCP 服务器的请求安全检查流程"
  >
    <div class="flex items-center justify-between gap-2 border-b border-default bg-muted/40 px-4 py-2">
      <span class="font-mono text-xs font-medium text-highlighted">请求安全检查流程</span>
      <span class="font-mono text-[11px] text-dimmed">选择要查看的检查项</span>
    </div>

    <div class="p-4">
      <div
        class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6"
        role="tablist"
        aria-label="安全检查阶段"
      >
        <button
          v-for="gate in gates"
          :key="gate.id"
          type="button"
          role="tab"
          :aria-selected="selectedId === gate.id"
          class="group relative flex flex-col items-start justify-between border p-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-primary"
          :class="selectedId === gate.id
            ? 'border-primary bg-primary/10'
            : 'border-default bg-elevated/40 hover:border-accented'"
          @click="selectedId = gate.id"
        >
          <div class="flex w-full items-center justify-between gap-1">
            <span
              class="font-mono text-[10px]"
              :class="selectedId === gate.id ? 'text-primary' : 'text-dimmed'"
            >
              {{ gate.order }}
            </span>
            <span
              class="whitespace-nowrap border px-1 py-0.5 font-mono text-[10px] leading-none"
              :class="gate.id === 'handler'
                ? 'border-primary/40 bg-primary/10 text-primary'
                : 'border-default bg-muted/60 text-muted'"
            >
              {{ gate.rejectCode }}
            </span>
          </div>
          <span class="mt-2 font-mono text-[11px] font-medium leading-tight text-highlighted">
            {{ gate.name }}
          </span>
        </button>
      </div>

      <div class="mt-3 border border-default bg-muted/30 p-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span class="grid font-mono text-xs font-medium text-primary">
              <span
                v-for="gate in gates"
                :key="gate.id"
                class="col-start-1 row-start-1"
                :class="{ invisible: gate.id !== selectedId }"
                :aria-hidden="gate.id !== selectedId"
              >{{ gate.order }}</span>
            </span>
            <span class="grid font-mono text-xs font-semibold text-highlighted">
              <span
                v-for="gate in gates"
                :key="gate.id"
                class="col-start-1 row-start-1"
                :class="{ invisible: gate.id !== selectedId }"
                :aria-hidden="gate.id !== selectedId"
              >{{ gate.name }}</span>
            </span>
          </div>
          <span class="grid font-mono text-[11px] text-dimmed">
            <span
              v-for="gate in gates"
              :key="gate.id"
              class="col-start-1 row-start-1"
              :class="{ invisible: gate.id !== selectedId }"
              :aria-hidden="gate.id !== selectedId"
            >默认值： {{ gate.defaultBehavior }}</span>
          </span>
        </div>
        <p class="grid mt-2 text-xs leading-relaxed text-default">
          <span
            v-for="gate in gates"
            :key="gate.id"
            class="col-start-1 row-start-1"
            :class="{ invisible: gate.id !== selectedId }"
            :aria-hidden="gate.id !== selectedId"
          >{{ gate.detail }}</span>
        </p>
      </div>
    </div>
  </figure>
</template>
