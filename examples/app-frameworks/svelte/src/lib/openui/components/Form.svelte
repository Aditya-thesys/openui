<script module lang="ts">
  import { z } from "zod/v4";
  import { schema as ButtonSchema } from "./Button.svelte";
  import { schema as InputSchema } from "./Input.svelte";
  import { schema as SelectSchema } from "./Select.svelte";
  import { schema as TextareaSchema } from "./Textarea.svelte";

  export const schema = z.object({
    name: z.string(),
    fields: z.array(z.union([InputSchema, SelectSchema, TextareaSchema])),
    buttons: z.array(ButtonSchema),
  });
</script>

<script lang="ts">
  import {
    createFormValidation,
    setFormNameContext,
    setFormValidationContext,
    type ComponentRenderProps,
  } from "@openuidev/svelte-lang";

  let { props, renderNode }: ComponentRenderProps<typeof schema> = $props();

  // Fields register their rules here; a primary Button validates the whole form before it submits.
  setFormValidationContext(createFormValidation());
  // Field values are stored under this form's name and sent along with the action.
  setFormNameContext(() => props.name);
</script>

<!-- The buttons run the actions, so the browser never submits the form itself. -->
<form
  data-openui="Form"
  aria-label={props.name}
  novalidate
  class="flex min-w-0 flex-col gap-5"
  onsubmit={(event) => event.preventDefault()}
>
  <div class="flex flex-col gap-4">
    {@render renderNode(props.fields)}
  </div>
  {#if props.buttons?.length}
    <div class="flex flex-wrap gap-2">
      {@render renderNode(props.buttons)}
    </div>
  {/if}
</form>
