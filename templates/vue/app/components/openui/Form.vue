<script setup lang="ts">
import {
  createFormValidation,
  provideFormName,
  provideFormValidation,
  type ComponentRenderProps,
} from "@openuidev/vue-lang";
import { computed } from "vue";
import type { FormProps } from "#shared/openui/library";
import { NodeView } from "./NodeView";

const p = defineProps<ComponentRenderProps<FormProps>>();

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
    <NodeView :node="p.renderNode(p.props.fields)" />
    <div class="flex flex-wrap gap-2 pt-1">
      <NodeView :node="p.renderNode(p.props.buttons)" />
    </div>
  </form>
</template>
