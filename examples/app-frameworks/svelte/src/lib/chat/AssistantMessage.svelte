<script lang="ts">
  import { Renderer, type ActionEvent, type OpenUIError } from "@openuidev/svelte-lang";
  import { library } from "$lib/openui/library";
  import type { ChatMessage } from "./stream";
  import ThinkingIndicator from "./ThinkingIndicator.svelte";

  let { message, isStreaming, onAction }: { message: ChatMessage; isStreaming: boolean; onAction: (event: ActionEvent) => void } =
    $props();

  const text = $derived(message.content);

  // The renderer keeps the last good output, so errors are only logged
  function onError(errors: OpenUIError[]) {
    if (errors.length && !isStreaming) console.warn("OpenUI errors", errors);
  }
</script>

<div data-role="assistant" class="min-w-0">
  {#if text.trim()}
    <Renderer response={text} {library} {isStreaming} {onAction} {onError} />
  {:else if isStreaming}
    <ThinkingIndicator />
  {/if}
</div>
