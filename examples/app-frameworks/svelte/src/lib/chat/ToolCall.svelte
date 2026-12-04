<script lang="ts">
  import CheckIcon from "@lucide/svelte/icons/check";
  import ChevronRightIcon from "@lucide/svelte/icons/chevron-right";
  import LoaderIcon from "@lucide/svelte/icons/loader-circle";
  import WrenchIcon from "@lucide/svelte/icons/wrench";
  import XIcon from "@lucide/svelte/icons/x";
  import * as Collapsible from "$lib/components/ui/collapsible";

  let {
    name,
    state,
    input,
    output,
    errorText,
  }: { name: string; state: string; input: unknown; output: unknown; errorText?: string } = $props();

  const done = $derived(state === "output-available");
  const failed = $derived(state === "output-error" || state === "output-denied");
  const json = (value: unknown) => JSON.stringify(value, null, 2);
</script>

<Collapsible.Root class="bg-card w-full rounded-lg border text-sm">
  <Collapsible.Trigger
    class="hover:bg-accent/50 focus-visible:ring-ring/50 group flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left outline-none focus-visible:ring-3"
  >
    <WrenchIcon class="text-muted-foreground size-3.5 shrink-0" aria-hidden="true" />
    <span class="min-w-0 flex-1 truncate font-mono text-xs">{name}</span>
    {#if failed}
      <span class="text-destructive flex items-center gap-1 text-xs"><XIcon class="size-3.5" />Failed</span>
    {:else if done}
      <span class="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
        <CheckIcon class="size-3.5" />Done
      </span>
    {:else}
      <span class="text-muted-foreground flex items-center gap-1 text-xs">
        <LoaderIcon class="size-3.5 animate-spin" />Running
      </span>
    {/if}
    <ChevronRightIcon
      class="text-muted-foreground size-4 shrink-0 transition-transform group-data-[state=open]:rotate-90"
      aria-hidden="true"
    />
  </Collapsible.Trigger>
  <Collapsible.Content class="flex flex-col gap-2 border-t px-3 py-2">
    <div>
      <div class="text-muted-foreground mb-1 text-xs font-medium">Input</div>
      <pre class="bg-muted max-h-48 overflow-auto rounded-md p-2 font-mono text-xs">{json(input ?? {})}</pre>
    </div>
    {#if done}
      <div>
        <div class="text-muted-foreground mb-1 text-xs font-medium">Output</div>
        <pre class="bg-muted max-h-64 overflow-auto rounded-md p-2 font-mono text-xs">{json(output)}</pre>
      </div>
    {:else if failed && errorText}
      <div class="text-destructive text-xs">{errorText}</div>
    {/if}
  </Collapsible.Content>
</Collapsible.Root>
