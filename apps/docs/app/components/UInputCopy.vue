<script setup lang="ts">
import { useClipboard } from '@vueuse/core'

defineProps({
  value: {
    type: String,
    required: true,
  },
})

const { copy, copied } = useClipboard()
</script>

<template>
  <div class="relative inline-flex items-center w-full sm:w-auto max-w-full">
    <UInput
      :model-value="value"
      size="lg"
      readonly
      aria-label="安装命令"
      class="w-full sm:w-88"
      :ui="{
        base: 'font-mono text-xs sm:text-[13px] pr-10 cursor-copy select-all',
      }"
      @click="copy(value)"
    >
      <template #trailing>
        <UButton
          :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
          color="neutral"
          variant="link"
          :padded="false"
          :ui="{ leadingIcon: 'size-4' }"
          :class="{ 'text-primary hover:text-primary/80': copied }"
          :aria-label="copied ? '已复制' : '复制命令'"
          @click.stop="copy(value)"
        />
      </template>
    </UInput>
  </div>
</template>
