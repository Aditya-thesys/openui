<script setup lang="ts">
import type { ComponentRenderProps } from "@openuidev/vue-lang";
import type { SelectSchema } from "#shared/openui/library";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useOpenUIField } from "@/composables/useOpenUIField";
import FieldShell from "./FieldShell.vue";

const p = defineProps<ComponentRenderProps<typeof SelectSchema>>();
const f = useOpenUIField(() => p.props);
const { field, value, error, isStreaming, required } = f;
</script>

<template>
  <div data-openui="Select">
    <FieldShell
      :label="p.props.label"
      :input-id="f.inputId"
      :error-id="f.errorId"
      :error="error"
      :required="required"
    >
      <Select
        v-model="value"
        :name="field.name"
        :disabled="isStreaming"
        @update:model-value="f.validate"
      >
        <SelectTrigger
          :id="f.inputId"
          class="w-full"
          :aria-invalid="error ? true : undefined"
          :aria-describedby="error ? f.errorId : undefined"
          :aria-required="required || undefined"
        >
          <SelectValue :placeholder="p.props.placeholder ?? 'Select…'" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="option in p.props.options ?? []" :key="option" :value="option">
            {{ option }}
          </SelectItem>
        </SelectContent>
      </Select>
    </FieldShell>
  </div>
</template>
