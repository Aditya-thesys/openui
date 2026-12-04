<script lang="ts">
  import type { ComponentRenderProps } from "@openuidev/svelte-lang";
  import { Textarea } from "$lib/components/ui/textarea";
  import type { TextareaProps } from "../schemas";
  import FieldShell from "./FieldShell.svelte";
  import { useFormField } from "./form-field.svelte";

  let { props }: ComponentRenderProps<TextareaProps> = $props();

  const id = $props.id();
  const field = useFormField(() => props);
</script>

<div data-openui="Textarea" class="contents">
  <FieldShell {id} label={props.label} required={field.required} error={field.error}>
    <Textarea
      {id}
      name={field.name}
      rows={3}
      placeholder={props.placeholder ?? ""}
      value={(field.value as string | undefined) ?? ""}
      disabled={field.disabled}
      aria-invalid={field.error ? true : undefined}
      aria-describedby={field.error ? `${id}-error` : undefined}
      onfocus={field.clearError}
      oninput={(event) => field.setValue(event.currentTarget.value)}
      onblur={(event) => field.validate(event.currentTarget.value)}
    />
  </FieldShell>
</div>
