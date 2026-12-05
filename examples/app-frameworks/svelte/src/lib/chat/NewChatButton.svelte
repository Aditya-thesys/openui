<script lang="ts">
  import SquarePenIcon from "@lucide/svelte/icons/square-pen";

  let { onclick }: { onclick: () => void } = $props();
</script>

<button
  type="button"
  class="bg-ink text-ink-foreground focus-visible:ring-ring grid size-8 place-items-center rounded-full outline-none hover:opacity-85 focus-visible:ring-2 focus-visible:ring-offset-2"
  aria-label="New chat"
  title="New chat"
  {onclick}
>
  <SquarePenIcon class="size-4" aria-hidden="true" />
</button>
