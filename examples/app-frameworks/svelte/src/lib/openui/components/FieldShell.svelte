<script lang="ts">
  import type { Snippet } from "svelte";
  import { Label } from "$lib/components/ui/label";

  let {
    id,
    label,
    required = false,
    error,
    children,
  }: { id: string; label: string; required?: boolean; error?: string; children: Snippet } = $props();
</script>

<div class="flex min-w-0 flex-col gap-2">
  <Label for={id}>
    {label}
    {#if required}<span class="text-destructive" aria-hidden="true">*</span>{/if}
  </Label>
  {@render children()}
  {#if error}
    <p id="{id}-error" class="text-destructive text-sm" role="alert">{error}</p>
  {/if}
</div>
