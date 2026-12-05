<script lang="ts">
  import ChevronRightIcon from "@lucide/svelte/icons/chevron-right";
  import CircleAlertIcon from "@lucide/svelte/icons/circle-alert";
  import LoaderIcon from "@lucide/svelte/icons/loader-circle";
  import SparklesIcon from "@lucide/svelte/icons/sparkles";
  import * as Collapsible from "$lib/components/ui/collapsible";

  let {
    name,
    state,
    input,
    output,
    errorText,
  }: { name: string; state: string; input: unknown; output: unknown; errorText?: string } = $props();

  const labels: Record<string, string> = {
    get_weather: "Checking the weather",
    get_stock_price: "Looking up the stock price",
    search_web: "Searching the web",
  };

  const done = $derived(state === "output-available");
  const failed = $derived(state === "output-error" || state === "output-denied");
  const label = $derived(labels[name] ?? "Behind the scenes");
  const json = (value: unknown) => JSON.stringify(value, null, 2);
</script>

<Collapsible.Root class="text-muted-foreground w-full text-sm">
  <Collapsible.Trigger
    class="hover:text-foreground focus-visible:ring-ring group flex items-center gap-1.5 rounded-md py-0.5 text-left outline-none focus-visible:ring-2"
  >
    {#if failed}
      <CircleAlertIcon class="text-danger size-3.5 shrink-0" aria-hidden="true" />
    {:else if done}
      <SparklesIcon class="size-3.5 shrink-0" aria-hidden="true" />
    {:else}
      <LoaderIcon class="size-3.5 shrink-0 animate-spin" aria-hidden="true" />
    {/if}
    <span>{label}{failed ? " failed" : ""}</span>
    <ChevronRightIcon class="size-3.5 shrink-0 transition-transform group-data-[state=open]:rotate-90" aria-hidden="true" />
  </Collapsible.Trigger>
  <Collapsible.Content class="bg-muted mt-2 flex flex-col gap-2 rounded-[12px] p-3">
    <div class="text-foreground font-mono text-xs">{name}</div>
    <div>
      <div class="mb-1 text-xs">Input</div>
      <pre class="max-h-48 overflow-auto font-mono text-xs">{json(input ?? {})}</pre>
    </div>
    {#if done}
      <div>
        <div class="mb-1 text-xs">Output</div>
        <pre class="max-h-64 overflow-auto font-mono text-xs">{json(output)}</pre>
      </div>
    {:else if failed && errorText}
      <div class="text-danger text-xs">{errorText}</div>
    {/if}
  </Collapsible.Content>
</Collapsible.Root>
