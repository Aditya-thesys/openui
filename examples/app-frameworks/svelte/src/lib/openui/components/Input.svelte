<script lang="ts">
  import type { ComponentRenderProps } from "@openuidev/svelte-lang";
  import { Input } from "$lib/components/ui/input";
  import type { InputProps } from "../schemas";
  import FieldShell from "./FieldShell.svelte";
  import { useFormField } from "./form-field.svelte";

  let { props }: ComponentRenderProps<InputProps> = $props();

  const id = $props.id();
  const field = useFormField(() => props);
</script>

<div data-openui="Input" class="contents">
  <FieldShell {id} label={props.label} required={field.required} error={field.error}>
    <Input
      {id}
      name={field.name}
      type={props.type ?? "text"}
      placeholder={props.placeholder ?? ""}
      value={(field.value as string | number | undefined) ?? ""}
      disabled={field.disabled}
      aria-invalid={field.error ? true : undefined}
      aria-describedby={field.error ? `${id}-error` : undefined}
      onfocus={field.clearError}
      oninput={(event) => field.setValue(event.currentTarget.value)}
      onblur={(event) => field.validate(event.currentTarget.value)}
    />
  </FieldShell>
</div>
