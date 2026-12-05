<script lang="ts">
  import type { ComponentRenderProps } from "@openuidev/svelte-lang";
  import { Input } from "$lib/components/ui/input";
  import type { InputSchema } from "../schemas";
  import FieldShell from "./FieldShell.svelte";
  import { createFormField } from "./form-field.svelte";

  let { props }: ComponentRenderProps<typeof InputSchema> = $props();

  const id = $props.id();
  const field = createFormField(() => props);
</script>

<div data-openui="Input" class="contents">
  <FieldShell {id} label={props.label} required={field.required} error={field.error}>
    <Input
      {id}
      name={field.name}
      type={props.type ?? "text"}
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
