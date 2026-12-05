<script module lang="ts">
  /** Form controls in generated UI: a quiet fill, 1px --input border, 16px text, 36px high. */
  export const fieldClass = "bg-field dark:bg-field rounded-lg text-base shadow-none md:text-base";
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import { Label } from "$lib/components/ui/label";

  /** Label, control and error message of one form field. */
  let {
    id,
    label,
    required = false,
    error,
    children,
  }: { id: string; label: string; required?: boolean; error?: string; children: Snippet } = $props();
</script>

<div class="flex min-w-0 flex-col gap-2">
  <Label for={id} class="gap-0.5 text-base leading-6 font-normal">
    {label}
    {#if required}<span aria-hidden="true">*</span>{/if}
  </Label>
  {@render children()}
  {#if error}
    <p id="{id}-error" class="text-danger text-sm" role="alert">{error}</p>
  {/if}
</div>
