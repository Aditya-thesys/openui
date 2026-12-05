<script lang="ts">
  import { Chat } from "@ai-sdk/svelte";
  import type { ActionEvent } from "@openuidev/svelte-lang";
  import SquarePenIcon from "@lucide/svelte/icons/square-pen";
  import { runAction } from "$lib/chat/actions";
  import AssistantMessage from "$lib/chat/AssistantMessage.svelte";
  import Composer from "$lib/chat/Composer.svelte";
  import ThinkingIndicator from "$lib/chat/ThinkingIndicator.svelte";
  import UserMessage from "$lib/chat/UserMessage.svelte";
  import * as Alert from "$lib/components/ui/alert";
  import { Button } from "$lib/components/ui/button";

  // Posts to /api/chat by default
  const chat = new Chat({});

  const busy = $derived(chat.status === "submitted" || chat.status === "streaming");
  const lastMessage = $derived(chat.messages.at(-1));

  function send(text: string) {
    if (busy || !text.trim()) return;
    chat.sendMessage({ text });
  }

  function onAction(event: ActionEvent) {
    if (!busy) runAction(event, send);
  }

  function newChat() {
    chat.stop();
    chat.messages = [];
    chat.clearError();
  }

  // Follow the stream
  let scroller = $state<HTMLElement>();
  $effect(() => {
    void JSON.stringify(lastMessage?.parts);
    scroller?.scrollTo({ top: scroller.scrollHeight });
  });
</script>

<div class="flex h-dvh flex-col">
  <header class="flex h-14 shrink-0 items-center justify-between border-b px-4">
    <h1 class="font-semibold">OpenUI + Svelte</h1>
    <Button variant="ghost" size="icon" aria-label="New chat" title="New chat" onclick={newChat}>
      <SquarePenIcon />
    </Button>
  </header>

  <main bind:this={scroller} class="flex-1 overflow-y-auto">
    <div class="mx-auto flex max-w-3xl flex-col gap-6 p-4">
      {#each chat.messages as message (message.id)}
        {#if message.role === "user"}
          <UserMessage {message} />
        {:else if message.role === "assistant"}
          <AssistantMessage {message} isStreaming={busy && message.id === lastMessage?.id} {onAction} />
        {/if}
      {/each}
      {#if busy && lastMessage?.role === "user"}
        <ThinkingIndicator />
      {/if}
      {#if chat.error && !busy}
        <Alert.Root variant="destructive">
          <Alert.Description class="flex items-center justify-between gap-3">
            {chat.error.message || "Something went wrong."}
            <Button variant="outline" size="sm" onclick={() => chat.regenerate()}>Retry</Button>
          </Alert.Description>
        </Alert.Root>
      {/if}
    </div>
  </main>

  <div class="mx-auto w-full max-w-3xl p-4">
    <Composer {busy} onSend={send} onStop={() => chat.stop()} />
  </div>
</div>
