<script lang="ts">
  import ArrowUpIcon from "@lucide/svelte/icons/arrow-up";
  import SquareIcon from "@lucide/svelte/icons/square";
  import { Button } from "$lib/components/ui/button";
  import { Textarea } from "$lib/components/ui/textarea";

  let { busy, onSend, onStop }: { busy: boolean; onSend: (text: string) => void; onStop: () => void } = $props();

  let value = $state("");

  function submit() {
    if (!value.trim() || busy) return;
    onSend(value.trim());
    value = "";
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      submit();
    }
  }
</script>

<div class="flex items-end gap-2">
  <Textarea bind:value {onkeydown} rows={1} placeholder="Ask anything..." aria-label="Message" class="max-h-48 min-h-10 resize-none" />
  {#if busy}
    <Button size="icon" aria-label="Stop" onclick={onStop}><SquareIcon /></Button>
  {:else}
    <Button size="icon" aria-label="Send" disabled={!value.trim()} onclick={submit}><ArrowUpIcon /></Button>
  {/if}
</div>
