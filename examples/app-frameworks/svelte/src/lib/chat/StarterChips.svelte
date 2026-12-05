<script lang="ts">
  import LightbulbIcon from "@lucide/svelte/icons/lightbulb";
  import { starters } from "./starters";

  let { onSelect }: { onSelect: (prompt: string) => void } = $props();
</script>

<div class="flex flex-wrap gap-2" role="group" aria-label="Suggestions">
  {#each starters as starter (starter.title)}
    <button
      type="button"
      class="border-input bg-background hover:bg-muted focus-visible:ring-ring flex items-center gap-1.5 rounded-[10px] border px-2.5 py-2 text-sm leading-5 transition-colors outline-none focus-visible:ring-2"
      onclick={() => onSelect(starter.prompt)}
    >
      <LightbulbIcon class="size-3.5 shrink-0" aria-hidden="true" />
      {starter.title}
    </button>
  {/each}
</div>
