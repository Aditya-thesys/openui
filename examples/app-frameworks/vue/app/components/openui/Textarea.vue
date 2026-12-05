<script setup lang="ts">
import type { ComponentRenderProps } from "@openuidev/vue-lang";
import type { TextareaSchema } from "#shared/openui/library";
import { Textarea } from "@/components/ui/textarea";
import { useOpenUIField } from "@/composables/useOpenUIField";
import FieldShell from "./FieldShell.vue";

const p = defineProps<ComponentRenderProps<typeof TextareaSchema>>();
const f = useOpenUIField(() => p.props);
const { field, value, error, isStreaming, required } = f;
</script>

<template>
  <div data-openui="Textarea">
    <FieldShell
      :label="p.props.label"
      :input-id="f.inputId"
      :error-id="f.errorId"
      :error="error"
      :required="required"
    >
      <Textarea
        :id="f.inputId"
        v-model="value"
        :name="field.name"
        :placeholder="p.props.placeholder ?? ''"
        :disabled="isStreaming"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="error ? f.errorId : undefined"
        :aria-required="required || undefined"
        class="min-h-24"
        @blur="f.validate"
      />
    </FieldShell>
  </div>
</template>
