<script lang="ts">
  import { Chat } from "@ai-sdk/svelte";
  import type { ActionEvent } from "@openuidev/svelte-lang";
  import RotateCcwIcon from "@lucide/svelte/icons/rotate-ccw";
  import { runAction } from "$lib/chat/actions";
  import AssistantMessage from "$lib/chat/AssistantMessage.svelte";
  import Composer from "$lib/chat/Composer.svelte";
  import { messageText } from "$lib/chat/message-text";
  import NewChatButton from "$lib/chat/NewChatButton.svelte";
  import StarterChips from "$lib/chat/StarterChips.svelte";
  import { loadMessages, saveMessages } from "$lib/chat/storage";
  import ThemeToggle from "$lib/chat/ThemeToggle.svelte";
  import ThinkingIndicator from "$lib/chat/ThinkingIndicator.svelte";
  import UserMessage from "$lib/chat/UserMessage.svelte";

  // Chat state and streaming from the AI SDK; posts to /api/chat by default
  const chat = new Chat({ messages: loadMessages() });

  const busy = $derived(chat.status === "submitted" || chat.status === "streaming");
  const lastMessage = $derived(chat.messages.at(-1));
  const empty = $derived(chat.messages.length === 0);
  // The thread title: the first user message
  const title = $derived.by(() => {
    const first = chat.messages.find((message) => message.role === "user");
    return first ? messageText(first) : "";
  });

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

<div class="bg-app-bg flex h-dvh">
  <!-- Desktop rail on the backdrop -->
  <nav class="hidden w-16 shrink-0 flex-col items-center gap-3 pt-4 md:flex" aria-label="Chat">
    <NewChatButton onclick={newChat} />
    <ThemeToggle />
  </nav>

  <!-- The chat panel -->
  <div class="bg-background flex min-w-0 flex-1 flex-col overflow-hidden md:my-1 md:mr-1 md:rounded-2xl">
    <header class="flex h-14 shrink-0 items-center gap-2 px-4">
      <span class="flex-1 truncate md:hidden">OpenUI + Svelte</span>
      <h1 class="hidden min-w-0 flex-1 truncate px-12 text-center text-sm md:block">{title}</h1>
      <div class="flex items-center gap-2 md:hidden">
        <ThemeToggle />
        <NewChatButton onclick={newChat} />
      </div>
    </header>

    <main bind:this={scroller} {onscroll} class="flex-1 overflow-x-hidden overflow-y-auto">
      {#if empty}
        <div class="mx-auto flex h-full w-full max-w-[760px] flex-col items-center justify-center gap-2 px-4 pb-8 text-center">
          <h2 class="text-2xl font-semibold">OpenUI + Svelte</h2>
          <p class="text-muted-foreground">Answers stream in as live Svelte components: cards, charts, tables and forms.</p>
        </div>
      {:else}
        <div class="mx-auto flex w-full max-w-[760px] flex-col gap-8 px-4 pt-2 pb-10">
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
            <div role="alert" class="bg-destructive/12 text-danger flex items-center gap-3 rounded-[12px] px-4 py-3 text-sm">
              <p class="min-w-0 flex-1 break-words">{chat.error.message || "Something went wrong."}</p>
              <button
                type="button"
                class="hover:bg-destructive/10 focus-visible:ring-ring flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 font-medium outline-none focus-visible:ring-2"
                onclick={() => chat.regenerate()}
              >
                <RotateCcwIcon class="size-3.5" aria-hidden="true" />
                Retry
              </button>
            </div>
          {/if}
        </div>
      {/if}
    </main>

    <div class="mx-auto flex w-full max-w-[760px] flex-col gap-3 px-4 pt-2 pb-4 md:pb-5">
      {#if empty}
        <StarterChips onSelect={send} />
      {/if}
      <Composer {busy} onSend={send} onStop={() => chat.stop()} />
    </div>
  </div>
</div>
