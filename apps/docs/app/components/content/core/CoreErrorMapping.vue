<script setup lang="ts">
import { ref } from 'vue'

interface Case {
  id: string
  label: string
  kind: 'tool' | 'protocol'
  code: string[]
  wire: string[]
  model: string
  observer: string
}

const cases: Case[] = [
  {
    id: 'error',
    label: 'throw Error',
    kind: 'tool',
    code: ['// a library error, such as a failed query', 'throw new Error(\'relation "invoices" does not exist\')'],
    wire: ['isError: true', '[500] mcp.TOOL_FAILED: The tool "get-report" failed on the server.', 'Why: The tool threw an error that is not meant for the client, so its details stay in the server logs.', 'Fix: Try again later, or continue without this tool. Server developers: throw an H3 or evlog error for a message the client should read.', 'More info: https://mcp-toolkit.nuxt.dev/1.x/reference/errors#mcptool_failed'],
    model: '只知道工具执行失败。原始消息记录在服务器上，仅当 NODE_ENV 为 development 时才会发送。',
    observer: 'error',
  },
  {
    id: 'h3',
    label: 'H3 createError',
    kind: 'tool',
    code: ['throw createError({', '  status: 404,', '  message: \'Order not found\',', '  data: { id },', '})'],
    wire: ['isError: true', '[404] Order not found', '{"id":"A-19"}'],
    model: '读取状态码、消息和序列化后的数据。',
    observer: 'error',
  },
  {
    id: 'evlog',
    label: 'evlog createError',
    kind: 'tool',
    code: ['throw createError({', '  status: 402,', '  message: \'Payment failed\',', '  why: \'The card was declined\',', '  fix: \'Ask the user for another card\',', '  link: \'https://example.com/errors/payment\',', '})'],
    wire: ['isError: true', '[402] Payment failed', 'Why: The card was declined', 'Fix: Ask the user for another card', 'More info: https://example.com/errors/payment'],
    model: '分行读取原因和修复方法，从而知道接下来可以尝试什么。',
    observer: 'error',
  },
  {
    id: 'returned',
    label: 'return isError',
    kind: 'tool',
    code: ['return {', '  isError: true,', '  content: [{ type: \'text\', text: \'Imported 18 of 20 rows.', '    Rows 4 and 11 have no email.\' }],', '}'],
    wire: ['isError: true', 'Imported 18 of 20 rows. Rows 4 and 11 have no email.'],
    model: '按您构建的形式读取结果。',
    observer: 'tool_error',
  },
  {
    id: 'invalid',
    label: '参数无效',
    kind: 'tool',
    code: ['// the client sent { query: \'bug\', limit: 500 }', '// the handler does not run'],
    wire: ['isError: true', 'Invalid input: limit: Too big: expected number to be <=100'],
    model: '按路径读取每个无效字段，通常会修正参数后再次调用。',
    observer: '无，处理程序未运行',
  },
  {
    id: 'scope',
    label: '缺少作用域',
    kind: 'protocol',
    code: ['// scopes: [\'admin\'], the token has only \'read\'', '// the handler does not run'],
    wire: ['JSON-RPC error -32003', 'The tool "ban-user" requires admin.', 'data: { requiredScopes: ["admin"], missingScopes: ["admin"] }'],
    model: '通常不会在对话中看到它。客户端可以请求用户使用缺少的作用域重新登录。',
    observer: 'refused',
  },
  {
    id: 'unknown',
    label: '未知工具',
    kind: 'protocol',
    code: ['// the client called a tool no server defines'],
    wire: ['JSON-RPC error -32602', 'Tool not found'],
    model: '通常不会在对话中看到它，因为请求本身有误。',
    observer: '无，处理程序未运行',
  },
]

const selectedId = ref('error')
</script>

<template>
  <figure
    class="my-6 border border-default bg-default not-prose"
    aria-label="工具以不同方式失败时，客户端收到的内容"
  >
    <div class="flex items-center justify-between gap-2 border-b border-default bg-muted/40 px-4 py-2">
      <span class="font-mono text-xs font-medium text-highlighted">tools/call 失败</span>
      <span class="font-mono text-[11px] text-dimmed">选择发生的情况</span>
    </div>

    <div class="p-4">
      <div
        class="flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="失败情况"
      >
        <button
          v-for="item in cases"
          :key="item.id"
          type="button"
          role="tab"
          :aria-selected="selectedId === item.id"
          class="flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
          :class="selectedId === item.id
            ? 'border-primary bg-primary/10 text-highlighted'
            : 'border-default bg-elevated/40 text-muted hover:border-accented'"
          @click="selectedId = item.id"
        >
          <span
            class="size-1.5 rounded-full"
            :class="item.kind === 'tool' ? 'bg-error' : 'bg-warning'"
          />
          {{ item.label }}
        </button>
      </div>

      <div
        class="mt-3 grid"
        role="tabpanel"
      >
        <div
          v-for="item in cases"
          :key="item.id"
          class="col-start-1 row-start-1"
          :class="{ invisible: item.id !== selectedId }"
          :aria-hidden="item.id !== selectedId"
        >
          <div
            class="grid gap-3 lg:grid-cols-2"
          >
            <div class="min-w-0 border border-default">
              <div class="border-b border-default px-3 py-1.5 font-mono text-[11px] text-dimmed">
                处理程序中
              </div>
              <pre class="whitespace-pre-wrap break-words bg-muted/30 px-3 py-2 font-mono text-[11px] leading-relaxed text-default"><div
                v-for="(line, index) in item.code"
                :key="`${item.id}-${index}`"
                :class="line.startsWith('//') ? 'text-dimmed' : ''"
              >{{ line }}</div></pre>
            </div>
            <div class="min-w-0 border border-default">
              <div class="flex items-center justify-between gap-2 border-b border-default px-3 py-1.5 font-mono text-[11px]">
                <span class="text-dimmed">客户端收到的内容</span>
                <span :class="item.kind === 'tool' ? 'text-error' : 'text-warning'">
                  {{ item.kind === 'tool' ? '工具错误' : '协议错误' }}
                </span>
              </div>
              <pre class="whitespace-pre-wrap break-words bg-muted/30 px-3 py-2 font-mono text-[11px] leading-relaxed text-highlighted"><div
                v-for="(line, index) in item.wire"
                :key="`${item.id}-wire-${index}`"
                :class="index === 0 ? (item.kind === 'tool' ? 'text-error' : 'text-warning') : ''"
              >{{ line }}</div></pre>
            </div>
          </div>

          <dl class="mt-3 grid gap-3 text-xs md:grid-cols-[1fr_minmax(0,14rem)]">
            <div>
              <dt class="font-mono text-[11px] text-dimmed">
                模型
              </dt>
              <dd class="mt-1 leading-relaxed text-default">
                {{ item.model }}
              </dd>
            </div>
            <div class="border border-default bg-muted/30 p-2.5 font-mono text-[11px]">
              <dt class="text-dimmed">
                观察器结果
              </dt>
              <dd class="mt-1 text-highlighted">
                {{ item.observer }}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  </figure>
</template>
