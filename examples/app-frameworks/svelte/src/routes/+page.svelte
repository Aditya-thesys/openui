<script lang="ts">
  import type { ActionEvent } from "@openuidev/svelte-lang";
  import SquarePenIcon from "@lucide/svelte/icons/square-pen";
  import { runAction } from "$lib/chat/actions";
  import AssistantMessage from "$lib/chat/AssistantMessage.svelte";
  import Composer from "$lib/chat/Composer.svelte";
  import { streamChat, type ChatMessage } from "$lib/chat/stream";
  import UserMessage from "$lib/chat/UserMessage.svelte";
  import * as Alert from "$lib/components/ui/alert";
  import { Button } from "$lib/components/ui/button";

  let messages = $state<ChatMessage[]>([]);
  let busy = $state(false);
  let error = $state<string>();
  let controller: AbortController | undefined;

  const lastMessage = $derived(messages.at(-1));

  // Streams the answer to the thread into a new assistant message
  async function run() {
    const thread = $state.snapshot(messages);
    controller = new AbortController();
    busy = true;
    error = undefined;
    messages.push({ id: crypto.randomUUID(), role: "assistant", content: "" });
    const reply = messages.at(-1)!;
    try {
      for await (const text of streamChat(thread, controller.signal)) reply.content += text;
    } catch (err) {
      if (!controller.signal.aborted) error = err instanceof Error ? err.message : String(err);
    } finally {
      if (!reply.content) messages = messages.filter((message) => message.id !== reply.id);
      busy = false;
    }
  }

  function send(text: string) {
    if (busy || !text.trim()) return;
    messages.push({ id: crypto.randomUUID(), role: "user", content: text });
    void run();
  }

  function onAction(event: ActionEvent) {
    if (!busy) runAction(event, send);
  }

  function retry() {
    if (lastMessage?.role === "assistant") messages.pop();
    void run();
  }

  function newChat() {
    controller?.abort();
    messages = [];
    error = undefined;
  }

  // Follow the stream
  let scroller = $state<HTMLElement>();
  $effect(() => {
    void lastMessage?.content;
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
      {#each messages as message (message.id)}
        {#if message.role === "user"}
          <UserMessage {message} />
        {:else if message.role === "assistant"}
          <AssistantMessage {message} isStreaming={busy && message.id === lastMessage?.id} {onAction} />
        {/if}
      {/each}
      {#if error && !busy}
        <Alert.Root variant="destructive">
          <Alert.Description class="flex items-center justify-between gap-3">
            {error}
            <Button variant="outline" size="sm" onclick={retry}>Retry</Button>
          </Alert.Description>
        </Alert.Root>
      {/if}
    </div>
  </main>

  <div class="mx-auto w-full max-w-3xl p-4">
    <Composer {busy} onSend={send} onStop={() => controller?.abort()} />
  </div>
</div>
