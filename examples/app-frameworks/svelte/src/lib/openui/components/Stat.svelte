<script module lang="ts">
  import { z } from "zod/v4";

  export const schema = z.object({
    label: z.string(),
    value: z.string(),
    change: z.string().optional(),
    trend: z.enum(["up", "down", "neutral"]).optional(),
  });
</script>

<script lang="ts">
  import type { ComponentRenderProps } from "@openuidev/svelte-lang";
  import MinusIcon from "@lucide/svelte/icons/minus";
  import TrendingDownIcon from "@lucide/svelte/icons/trending-down";
  import TrendingUpIcon from "@lucide/svelte/icons/trending-up";

  let { props }: ComponentRenderProps<typeof schema> = $props();

  const trend = $derived(props.trend ?? "neutral");
  const trendClass = {
    up: "text-success",
    down: "text-danger",
    neutral: "text-muted-foreground",
  } as const;
</script>

<div data-openui="Stat" class="bg-muted flex min-w-0 flex-col gap-1 rounded-[12px] border px-3 py-2.5">
  <span class="text-muted-foreground line-clamp-2 text-sm">{props.label}</span>
  <span class="truncate text-xl font-semibold tabular-nums">{props.value}</span>
  {#if props.change}
    <span class="inline-flex w-fit items-center gap-1 text-sm {trendClass[trend]}">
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
