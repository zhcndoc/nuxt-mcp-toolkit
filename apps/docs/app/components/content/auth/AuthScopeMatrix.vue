<script setup lang="ts">
import { ref } from 'vue'

interface Definition {
  name: string
  kind: string
  scopes: string[]
}

interface Token {
  id: string
  label: string
  granted: string[] | null
}

const definitions: Definition[] = [
  { name: 'ping', kind: 'tool', scopes: [] },
  { name: 'list-projects', kind: 'tool', scopes: ['projects:read'] },
  { name: 'create-project', kind: 'tool', scopes: ['projects:write'] },
  { name: 'project://{id}', kind: 'resource', scopes: ['projects:read'] },
]

const tokens: Token[] = [
  { id: 'read', label: 'projects:read', granted: ['projects:read'] },
  { id: 'both', label: 'projects:read projects:write', granted: ['projects:read', 'projects:write'] },
  { id: 'none', label: '无作用域', granted: [] },
  { id: 'plain', label: '普通身份验证，未启用 OAuth', granted: null },
]

const selectedId = ref('read')

function missing(token: Token, definition: Definition): string[] {
  return definition.scopes.filter(scope => !token.granted?.includes(scope))
}

function challenge(token: Token): string | undefined {
  const refused = definitions.find(definition => missing(token, definition).length > 0)
  if (!refused) return undefined
  return [...new Set([...(token.granted ?? []), ...refused.scopes])].join(' ')
}
</script>

<template>
  <figure
    class="my-6 border border-default bg-default not-prose"
    aria-label="不同作用域组合下，令牌可以列出并调用哪些定义"
  >
    <div class="flex items-center justify-between gap-2 border-b border-default bg-muted/40 px-4 py-2">
      <span class="font-mono text-xs font-medium text-highlighted">作用域 → 列出和调用</span>
      <span class="font-mono text-[11px] text-dimmed">选择令牌</span>
    </div>

    <div class="p-4">
      <div
        class="flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="已授予的作用域"
      >
        <button
          v-for="token in tokens"
          :key="token.id"
          type="button"
          role="tab"
          :aria-selected="selectedId === token.id"
          class="border px-2.5 py-1 font-mono text-[11px] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
          :class="selectedId === token.id
            ? 'border-primary bg-primary/10 text-highlighted'
            : 'border-default bg-elevated/40 text-muted hover:border-accented'"
          @click="selectedId = token.id"
        >
          {{ token.label }}
        </button>
      </div>

      <div
        class="mt-3 grid"
        role="tabpanel"
      >
        <div
          v-for="token in tokens"
          :key="token.id"
          class="col-start-1 row-start-1 min-w-0"
          :class="{ invisible: token.id !== selectedId }"
          :aria-hidden="token.id !== selectedId"
        >
          <div class="overflow-x-auto border border-default">
            <table class="w-full min-w-[34rem] font-mono text-[11px]">
              <thead>
                <tr class="border-b border-default text-left text-dimmed">
                  <th class="px-3 py-1.5 font-normal">
                    定义
                  </th>
                  <th class="px-3 py-1.5 font-normal">
                    scopes
                  </th>
                  <th class="px-3 py-1.5 font-normal">
                    是否列出
                  </th>
                  <th class="px-3 py-1.5 font-normal">
                    调用或读取
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="definition in definitions"
                  :key="definition.name"
                  class="border-b border-default last:border-b-0"
                >
                  <td class="whitespace-nowrap px-3 py-1.5 text-highlighted">
                    {{ definition.name }}
                    <span class="text-dimmed">{{ definition.kind }}</span>
                  </td>
                  <td class="whitespace-nowrap px-3 py-1.5 text-muted">
                    {{ definition.scopes.length ? definition.scopes.join(' ') : '—' }}
                  </td>
                  <td class="whitespace-nowrap px-3 py-1.5 text-muted">
                    是
                  </td>
                  <td
                    class="whitespace-nowrap px-3 py-1.5"
                    :class="missing(token, definition).length ? 'text-error' : 'text-success'"
                  >
                    {{ missing(token, definition).length ? `-32003，缺少 ${missing(token, definition).join(' ')}` : '可执行' }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="mt-3 border border-default bg-muted/30 px-3 py-2 font-mono text-[11px] leading-relaxed">
            <div class="text-dimmed">
              新版协议首次被拒绝的调用
            </div>
            <div
              v-if="token.granted === null"
              class="mt-1 text-highlighted"
            >
              403，不附带质询。未启用 OAuth 时没有可用于追加授权的令牌，因此所有要求作用域的调用都会被拒绝。
            </div>
            <div
              v-else-if="challenge(token)"
              class="mt-1 break-words text-highlighted"
            >
              403 WWW-Authenticate: Bearer error="insufficient_scope", scope="{{ challenge(token) }}"
            </div>
            <div
              v-else
              class="mt-1 text-highlighted"
            >
              无。所有调用都通过了作用域检查，仍需由您的服务判断哪些项目属于调用方。
            </div>
          </div>
        </div>
      </div>
    </div>
  </figure>
</template>
