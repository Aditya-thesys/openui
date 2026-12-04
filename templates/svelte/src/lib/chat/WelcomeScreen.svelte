<script lang="ts">
  import ArrowUpRightIcon from "@lucide/svelte/icons/arrow-up-right";
  import ChartColumnIcon from "@lucide/svelte/icons/chart-column";
  import ClipboardListIcon from "@lucide/svelte/icons/clipboard-list";
  import CloudSunIcon from "@lucide/svelte/icons/cloud-sun";
  import ColumnsIcon from "@lucide/svelte/icons/columns-3";
  import { starters } from "./starters";

  let { onSelect }: { onSelect: (prompt: string) => void } = $props();

  const icons = [ChartColumnIcon, ClipboardListIcon, CloudSunIcon, ColumnsIcon];
</script>

<div class="mx-auto flex w-full max-w-3xl flex-col items-center gap-8 px-4 py-12 sm:py-20">
  <div class="flex flex-col items-center gap-3 text-center">
    <h1 class="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">What can I build for you?</h1>
    <p class="text-muted-foreground max-w-md text-balance">
      Answers stream in as live Svelte components: cards, charts, tables and forms.
    </p>
  </div>
  <div class="grid w-full gap-3 sm:grid-cols-2">
    {#each starters as starter, i (starter.title)}
      {@const Icon = icons[i]}
      <button
        type="button"
        class="group bg-card hover:bg-accent/60 focus-visible:ring-ring/50 flex items-start gap-3 rounded-xl border p-4 text-left shadow-xs transition-colors outline-none focus-visible:ring-3"
        onclick={() => onSelect(starter.prompt)}
      >
        <span class="bg-muted text-muted-foreground grid size-9 shrink-0 place-items-center rounded-lg">
          <Icon class="size-4" />
        </span>
        <span class="flex min-w-0 flex-1 flex-col gap-0.5">
          <span class="text-sm font-medium">{starter.title}</span>
          <span class="text-muted-foreground text-xs">{starter.description}</span>
        </span>
        <ArrowUpRightIcon
          class="text-muted-foreground size-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
          aria-hidden="true"
        />
      </button>
    {/each}
  </div>
</div>
