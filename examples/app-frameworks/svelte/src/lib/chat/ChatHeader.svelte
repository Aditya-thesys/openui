<script lang="ts">
  import SquarePenIcon from "@lucide/svelte/icons/square-pen";
  import { Button } from "$lib/components/ui/button";
  import ThemeToggle from "./ThemeToggle.svelte";

  let { onNewChat, canReset }: { onNewChat: () => void; canReset: boolean } = $props();
</script>

<header class="bg-background/80 supports-backdrop-filter:bg-background/60 sticky top-0 z-10 border-b backdrop-blur">
  <div class="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2 px-4">
    <div class="flex min-w-0 items-center gap-2.5">
      <div class="grid size-8 shrink-0 place-items-center rounded-lg bg-[#ff3e00] text-white shadow-sm" aria-hidden="true">
        <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <path d="M6 7h12M6 12h8M6 17h10" />
        </svg>
      </div>
      <span class="truncate font-semibold tracking-tight">OpenUI + Svelte</span>
    </div>
    <div class="flex items-center gap-1">
      <Button variant="ghost" size="sm" onclick={onNewChat} disabled={!canReset}>
        <SquarePenIcon />
        <span class="hidden sm:inline">New chat</span>
        <span class="sr-only sm:hidden">New chat</span>
      </Button>
      <ThemeToggle />
    </div>
  </div>
</header>
