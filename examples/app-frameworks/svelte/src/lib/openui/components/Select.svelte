<script module lang="ts">
  import { z } from "zod/v4";
  import { rulesSchema } from "../rules";

  export const schema = z.object({
    name: z.string(),
    label: z.string(),
    options: z.array(z.string()),
    placeholder: z.string().optional(),
    rules: rulesSchema,
  });
</script>

<script lang="ts">
  import {
    createStateField,
    getFormValidation,
    getOpenUIContext,
    parseStructuredRules,
    type ComponentRenderProps,
  } from "@openuidev/svelte-lang";
  import * as Select from "$lib/components/ui/select";
  import FieldShell, { fieldClass } from "./FieldShell.svelte";

  let { props }: ComponentRenderProps<typeof schema> = $props();

  const id = $props.id();
  const ui = getOpenUIContext();
  const validation = getFormValidation();
  // The value lives in the OpenUI store under the Form's name, never in local state
  const field = createStateField<string>(() => props.name);
  const rules = $derived(parseStructuredRules(props.rules));
  const error = $derived(validation?.errors[field.name]);

  // Register the rules with the Form once the field has streamed in
  $effect(() => {
    if (ui.isStreaming || !validation || rules.length === 0) return;
    const name = field.name;
    validation.registerField(name, rules, () => field.value);
    return () => validation.unregisterField(name);
  });

  function onValueChange(next: string) {
    if (rules.length) validation?.validateField(field.name, next, rules);
  }
</script>

<div data-openui="Select" class="contents">
  <FieldShell {id} label={props.label} required={rules.some((rule) => rule.type === "required")} {error}>
    <Select.Root type="single" name={field.name} disabled={ui.isStreaming} bind:value={field.value} {onValueChange}>
      <Select.Trigger
        {id}
        class="{fieldClass} w-full data-[size=default]:h-9"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
      >
        {#if field.value}{field.value}{:else}<span class="text-muted-foreground">{props.placeholder ?? "Select…"}</span>{/if}
      </Select.Trigger>
      <Select.Content>
        {#each props.options ?? [] as option (option)}
          <Select.Item value={option} label={option} class="text-base" />
        {/each}
      </Select.Content>
    </Select.Root>
  </FieldShell>
</div>
