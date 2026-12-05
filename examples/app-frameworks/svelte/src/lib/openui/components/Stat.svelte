<script lang="ts">
  import type { ComponentRenderProps } from "@openuidev/svelte-lang";
  import MinusIcon from "@lucide/svelte/icons/minus";
  import TrendingDownIcon from "@lucide/svelte/icons/trending-down";
  import TrendingUpIcon from "@lucide/svelte/icons/trending-up";
  import type { StatSchema } from "../schemas";

  let { props }: ComponentRenderProps<typeof StatSchema> = $props();

  const trend = $derived(props.trend ?? "neutral");
  const trendClass = {
    up: "text-emerald-600 bg-emerald-500/10 dark:text-emerald-400",
    down: "text-red-600 bg-red-500/10 dark:text-red-400",
    neutral: "text-muted-foreground bg-muted",
  } as const;
</script>

<div data-openui="Stat" class="bg-card text-card-foreground flex min-w-0 flex-col gap-1 rounded-xl border p-4 shadow-xs">
  <span class="text-muted-foreground line-clamp-2 text-sm">{props.label}</span>
  <span class="truncate text-2xl font-semibold tracking-tight tabular-nums">{props.value}</span>
  {#if props.change}
    <span class="inline-flex w-fit items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium {trendClass[trend]}">
      {#if trend === "up"}
        <TrendingUpIcon class="size-3.5" aria-hidden="true" />
      {:else if trend === "down"}
        <TrendingDownIcon class="size-3.5" aria-hidden="true" />
      {:else}
        <MinusIcon class="size-3.5" aria-hidden="true" />
      {/if}
      {props.change}
    </span>
  {/if}
</div>
