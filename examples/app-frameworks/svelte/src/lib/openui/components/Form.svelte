<script lang="ts">
  import {
    createFormValidation,
    setFormNameContext,
    setFormValidationContext,
    type ComponentRenderProps,
  } from "@openuidev/svelte-lang";
  import type { FormSchema } from "../schemas";

  let { props, renderNode }: ComponentRenderProps<typeof FormSchema> = $props();

  // Fields register their rules here; a primary Button validates the whole form before it submits.
  setFormValidationContext(createFormValidation());
  // Field values are stored under this form's name and sent along with the action.
  setFormNameContext(() => props.name);
</script>

<div data-openui="Form" role="form" aria-label={props.name} class="flex min-w-0 flex-col gap-5">
  <div class="flex flex-col gap-4">
    {@render renderNode(props.fields)}
  </div>
  {#if props.buttons?.length}
    <div class="flex flex-wrap gap-2">
      {@render renderNode(props.buttons)}
    </div>
  {/if}
</div>
