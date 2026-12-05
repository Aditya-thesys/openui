<script lang="ts">
  import ArrowUpIcon from "@lucide/svelte/icons/arrow-up";
  import SquareIcon from "@lucide/svelte/icons/square";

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

<div
  class="bg-background flex min-h-14 items-end gap-2 rounded-[28px] border border-transparent py-[11px] pr-3 pl-6 shadow-(--composer-shadow)"
>
  <label for="composer" class="sr-only">Message</label>
  <textarea
    id="composer"
    bind:this={textarea}
    bind:value
    {onkeydown}
    rows={1}
    placeholder="Ask anything..."
    class="placeholder:text-muted-foreground max-h-[200px] min-h-8 flex-1 resize-none self-center bg-transparent py-1 text-[15px] leading-6 outline-none"
  ></textarea>
  {#if busy}
    <button
      type="button"
      class="bg-ink text-ink-foreground focus-visible:ring-ring grid size-8 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      onclick={onStop}
      aria-label="Stop"
    >
      <SquareIcon class="size-3 fill-current" aria-hidden="true" />
    </button>
  {:else}
    <button
      type="button"
      class="bg-ink text-ink-foreground focus-visible:ring-ring grid size-8 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      disabled={!value.trim()}
      onclick={submit}
      aria-label="Send"
    >
      <ArrowUpIcon class="size-4" aria-hidden="true" />
    </button>
  {/if}
</div>
