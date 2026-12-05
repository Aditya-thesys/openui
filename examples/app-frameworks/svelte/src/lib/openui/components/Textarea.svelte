<script lang="ts">
  import type { ComponentRenderProps } from "@openuidev/svelte-lang";
  import { Textarea } from "$lib/components/ui/textarea";
  import type { TextareaSchema } from "../schemas";
  import FieldShell from "./FieldShell.svelte";
  import { createFormField } from "./form-field.svelte";

  let { props }: ComponentRenderProps<typeof TextareaSchema> = $props();

  const id = $props.id();
  const field = createFormField(() => props);
</script>

<div data-openui="Textarea" class="contents">
  <FieldShell {id} label={props.label} required={field.required} error={field.error}>
    <Textarea
      {id}
      name={field.name}
      rows={3}
      placeholder={props.placeholder ?? ""}
      bind:value={field.value}
      disabled={field.disabled}
      aria-invalid={field.error ? true : undefined}
      aria-describedby={field.error ? `${id}-error` : undefined}
      onfocus={field.clearError}
      onblur={(event) => field.validate(event.currentTarget.value)}
    />
  </FieldShell>
</div>
