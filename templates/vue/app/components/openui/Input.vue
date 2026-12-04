<script setup lang="ts">
import type { ComponentRenderProps } from "@openuidev/vue-lang";
import type { InputProps } from "#shared/openui/library";
import { Input } from "@/components/ui/input";
import { useOpenUIField } from "@/composables/useOpenUIField";
import FieldShell from "./FieldShell.vue";

const p = defineProps<ComponentRenderProps<InputProps>>();
const f = useOpenUIField(() => p.props);
const { field, error, isStreaming, required } = f;
</script>

<template>
  <div data-openui="Input">
    <FieldShell
      :label="p.props.label"
      :input-id="f.inputId"
      :error-id="f.errorId"
      :error="error"
      :required="required"
    >
      <Input
        :id="f.inputId"
        :name="field.name"
        :type="p.props.type ?? 'text'"
        :placeholder="p.props.placeholder ?? ''"
        :model-value="(field.value as string | number | undefined) ?? ''"
        :disabled="isStreaming"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="error ? f.errorId : undefined"
        :aria-required="required || undefined"
        @update:model-value="f.setValue"
        @blur="f.validate"
      />
    </FieldShell>
  </div>
</template>
