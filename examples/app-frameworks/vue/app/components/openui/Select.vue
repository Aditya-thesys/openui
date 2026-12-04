<script setup lang="ts">
import type { ComponentRenderProps } from "@openuidev/vue-lang";
import type { SelectProps } from "#shared/openui/library";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useOpenUIField } from "@/composables/useOpenUIField";
import FieldShell from "./FieldShell.vue";

const p = defineProps<ComponentRenderProps<SelectProps>>();
const f = useOpenUIField(() => p.props);
const { field, error, isStreaming, required } = f;

function onChange(value: unknown) {
  f.setValue(value);
  // A choice is final: validate now instead of waiting for a blur.
  f.validate();
}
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
        :name="field.name"
        :model-value="(field.value as string | undefined) ?? ''"
        :disabled="isStreaming"
        @update:model-value="onChange"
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
