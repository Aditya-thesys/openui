<script setup lang="ts">
import {
  createFormValidation,
  provideFormName,
  provideFormValidation,
  RenderNode,
  type ComponentRenderProps,
} from "@openuidev/vue-lang";
import { computed } from "vue";
import type { FormSchema } from "#shared/openui/library";

const p = defineProps<ComponentRenderProps<typeof FormSchema>>();

// Fields register their rules here; a primary Button validates the form before its action runs.
provideFormValidation(createFormValidation());
// Fields store their values under this form's name; actions send that form state to the model.
provideFormName(computed(() => p.props.name));
</script>

<template>
  <form
    data-openui="Form"
    :aria-label="p.props.name"
    class="flex min-w-0 flex-col gap-4"
    novalidate
    @submit.prevent
  >
    <RenderNode :value="p.props.fields" />
    <div class="flex flex-wrap gap-2 pt-1">
      <RenderNode :value="p.props.buttons" />
    </div>
  </form>
</template>
