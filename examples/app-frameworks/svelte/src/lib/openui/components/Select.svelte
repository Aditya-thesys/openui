<script lang="ts">
  import type { ComponentRenderProps } from "@openuidev/svelte-lang";
  import * as Select from "$lib/components/ui/select";
  import type { SelectSchema } from "../schemas";
  import FieldShell from "./FieldShell.svelte";
  import { createFormField } from "./form-field.svelte";

  let { props }: ComponentRenderProps<typeof SelectSchema> = $props();

  const id = $props.id();
  const field = createFormField(() => props);
  const value = $derived((field.value as string | undefined) ?? "");
</script>

<div data-openui="Select" class="contents">
  <FieldShell {id} label={props.label} required={field.required} error={field.error}>
    <Select.Root
      type="single"
      name={field.name}
      disabled={field.disabled}
      bind:value={
        () => value,
        (next) => {
          field.value = next;
          field.validate(next);
        }
      }
    >
      <Select.Trigger
        {id}
        class="w-full"
        aria-invalid={field.error ? true : undefined}
        aria-describedby={field.error ? `${id}-error` : undefined}
      >
        {#if value}{value}{:else}<span class="text-muted-foreground">{props.placeholder ?? "Select…"}</span>{/if}
      </Select.Trigger>
      <Select.Content>
        {#each props.options ?? [] as option (option)}
          <Select.Item value={option} label={option} />
        {/each}
      </Select.Content>
    </Select.Root>
  </FieldShell>
</div>
