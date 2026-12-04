<script lang="ts">
  import { Chat } from "@ai-sdk/svelte";
  import type { ActionEvent } from "@openuidev/svelte-lang";
  import CircleAlertIcon from "@lucide/svelte/icons/circle-alert";
  import RotateCcwIcon from "@lucide/svelte/icons/rotate-ccw";
  import { Button } from "$lib/components/ui/button";
  import { runAction } from "$lib/chat/actions";
  import AssistantMessage from "$lib/chat/AssistantMessage.svelte";
  import ChatHeader from "$lib/chat/ChatHeader.svelte";
  import Composer from "$lib/chat/Composer.svelte";
  import { loadMessages, saveMessages } from "$lib/chat/storage";
  import ThinkingIndicator from "$lib/chat/ThinkingIndicator.svelte";
  import UserMessage from "$lib/chat/UserMessage.svelte";
  import WelcomeScreen from "$lib/chat/WelcomeScreen.svelte";

  // Chat state and streaming from the AI SDK; posts to /api/chat by default
  const chat = new Chat({ messages: loadMessages() });

  const busy = $derived(chat.status === "submitted" || chat.status === "streaming");
  const lastMessage = $derived(chat.messages.at(-1));

  function send(text: string) {
    if (busy || !text.trim()) return;
    chat.sendMessage({ text });
  }

  function onAction(event: ActionEvent) {
    if (busy) return;
    runAction(event, send);
  }

  function newChat() {
    if (busy) chat.stop();
    chat.messages = [];
    chat.clearError();
  }

  // Persist finished turns
  $effect(() => {
    if (chat.status === "ready" || chat.status === "error") saveMessages(chat.messages);
  });

  // Follow the stream while the user is at the bottom
  let scroller = $state<HTMLElement>();
  let pinned = true;
  function onscroll() {
    if (!scroller) return;
    pinned = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 80;
  }
  $effect(() => {
    void chat.messages.length;
    void JSON.stringify(lastMessage?.parts);
    void chat.status;
    if (scroller && pinned) requestAnimationFrame(() => scroller?.scrollTo({ top: scroller.scrollHeight }));
  });
</script>

<div class="bg-background flex h-dvh flex-col">
  <ChatHeader onNewChat={newChat} canReset={chat.messages.length > 0 || !!chat.error} />

  <main bind:this={scroller} {onscroll} class="flex-1 overflow-x-hidden overflow-y-auto">
    {#if chat.messages.length === 0}
      <WelcomeScreen onSelect={send} />
    {:else}
      <div class="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6">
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
      </div>
    {/if}
  </main>

  <div class="mx-auto w-full max-w-3xl px-4 pt-2 pb-4">
    {#if chat.error && !busy}
      <div
        role="alert"
        class="border-destructive/40 bg-destructive/5 text-destructive mb-3 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm"
      >
        <CircleAlertIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p class="min-w-0 flex-1 break-words">{chat.error.message || "Something went wrong."}</p>
        <Button size="sm" variant="outline" onclick={() => chat.regenerate()}>
          <RotateCcwIcon />
          Retry
        </Button>
      </div>
    {/if}
    <Composer {busy} onSend={send} onStop={() => chat.stop()} />
    <p class="text-muted-foreground mt-2 text-center text-xs">
      Built with <a class="underline underline-offset-2" href="https://openui.com" target="_blank" rel="noreferrer">OpenUI</a>
      and SvelteKit.
    </p>
  </div>
</div>
