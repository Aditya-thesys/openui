<script module lang="ts">
  import { z } from "zod/v4";
  import { rulesSchema } from "../rules";

  export const schema = z.object({
    name: z.string(),
    label: z.string(),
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
  import { Textarea } from "$lib/components/ui/textarea";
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
</script>

<div data-openui="Textarea" class="contents">
  <FieldShell {id} label={props.label} required={rules.some((rule) => rule.type === "required")} {error}>
    <Textarea
      {id}
      name={field.name}
      rows={4}
      placeholder={props.placeholder ?? ""}
      bind:value={field.value}
      disabled={ui.isStreaming}
      class="{fieldClass} min-h-28 py-2"
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      onfocus={() => validation?.clearFieldError(field.name)}
      oninput={() => validation?.clearFieldError(field.name)}
      onblur={(event) => rules.length && validation?.validateField(field.name, event.currentTarget.value, rules)}
    />
  </FieldShell>
</div>
