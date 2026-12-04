<script lang="ts">
  import ArrowUpIcon from "@lucide/svelte/icons/arrow-up";
  import SquareIcon from "@lucide/svelte/icons/square";
  import { Button } from "$lib/components/ui/button";

  let {
    busy,
    onSend,
    onStop,
  }: { busy: boolean; onSend: (text: string) => void; onStop: () => void } = $props();

  let value = $state("");
  let textarea = $state<HTMLTextAreaElement>();

  // Grow with the content, up to a limit
  $effect(() => {
    void value;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
  });

  function submit() {
    const text = value.trim();
    if (!text || busy) return;
    onSend(text);
    value = "";
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      submit();
    }
  }
</script>

<form
  class="bg-card focus-within:border-ring focus-within:ring-ring/50 flex items-end gap-2 rounded-2xl border p-2 shadow-sm transition-shadow focus-within:ring-3"
  onsubmit={(event) => {
    event.preventDefault();
    submit();
  }}
>
  <label for="composer" class="sr-only">Message</label>
  <textarea
    id="composer"
    bind:this={textarea}
    bind:value
    {onkeydown}
    rows={1}
    placeholder="Ask anything…"
    class="placeholder:text-muted-foreground max-h-[200px] min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-base outline-none sm:text-sm"
  ></textarea>
  {#if busy}
    <Button type="button" size="icon" variant="secondary" class="rounded-xl" onclick={onStop} aria-label="Stop">
      <SquareIcon class="fill-current" />
    </Button>
  {:else}
    <Button type="submit" size="icon" class="rounded-xl" disabled={!value.trim()} aria-label="Send">
      <ArrowUpIcon />
    </Button>
  {/if}
</form>
