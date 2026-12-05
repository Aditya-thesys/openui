<script setup lang="ts">
import { CircleAlert, LoaderCircle, SquarePen } from "@lucide/vue";
import type { ActionEvent } from "@openuidev/vue-lang";
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import AssistantMessage from "@/components/chat/AssistantMessage.vue";
import Composer from "@/components/chat/Composer.vue";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { runChatAction, userDisplayText } from "@/lib/chat";
import { streamChat, type ChatMessage } from "@/lib/stream";

const messages = ref<ChatMessage[]>([]);
const busy = ref(false);
const error = ref<string>();
let controller: AbortController | undefined;

const waiting = computed(() => busy.value && !messages.value.at(-1)?.content);

// Streams the answer to the thread into a new assistant message.
async function run() {
  const thread = messages.value.slice();
  controller = new AbortController();
  busy.value = true;
  error.value = undefined;
  messages.value.push({ id: crypto.randomUUID(), role: "assistant", content: "" });
  const reply = messages.value.at(-1)!;
  try {
    for await (const text of streamChat(thread, controller.signal)) reply.content += text;
  } catch (err) {
    if (!controller.signal.aborted) error.value = err instanceof Error ? err.message : String(err);
  } finally {
    if (!reply.content) messages.value = messages.value.filter((message) => message.id !== reply.id);
    busy.value = false;
  }
}

function send(text: string) {
  if (busy.value) return;
  atBottom = true;
  messages.value.push({ id: crypto.randomUUID(), role: "user", content: text });
  void run();
}

function onAction(event: ActionEvent) {
  if (!busy.value) runChatAction(event, send);
}

function stop() {
  controller?.abort();
}

function newChat() {
  stop();
  messages.value = [];
  error.value = undefined;
}

function retry() {
  if (messages.value.at(-1)?.role === "assistant") messages.value.pop();
  void run();
}

// Follow the stream to the bottom unless the reader scrolled up.
const scroller = ref<HTMLElement>();
const content = ref<HTMLElement>();
let atBottom = true;
const observer = new ResizeObserver(() => {
  if (atBottom && scroller.value) scroller.value.scrollTop = scroller.value.scrollHeight;
});
function onScroll() {
  const el = scroller.value!;
  atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
}
onMounted(() => observer.observe(content.value!));
onBeforeUnmount(() => observer.disconnect());
</script>

<template>
  <div class="flex h-dvh flex-col">
    <header class="flex h-14 shrink-0 items-center justify-between border-b px-4">
      <h1 class="font-semibold">OpenUI + Vue</h1>
      <Button variant="ghost" size="icon" aria-label="New chat" title="New chat" @click="newChat">
        <SquarePen />
      </Button>
    </header>

    <main ref="scroller" class="flex-1 overflow-y-auto" @scroll.passive="onScroll">
      <div ref="content" class="mx-auto flex max-w-3xl flex-col gap-6 p-4" aria-live="polite">
        <p v-if="messages.length === 0" class="text-muted-foreground pt-16 text-center">
          Ask for a dashboard, a chart, a table or a form.
        </p>
        <template v-for="(message, i) in messages" :key="message.id">
          <div
            v-if="message.role === 'user'"
            data-role="user"
            class="bg-primary text-primary-foreground max-w-[80%] self-end rounded-lg px-4 py-2 whitespace-pre-wrap"
          >
            {{ userDisplayText(message) }}
          </div>
          <AssistantMessage
            v-else-if="message.role === 'assistant'"
            :message="message"
            :is-streaming="busy && i === messages.length - 1"
            @action="onAction"
          />
        </template>
        <div v-if="waiting" class="text-muted-foreground flex items-center gap-2 text-sm" role="status">
          <LoaderCircle class="size-4 animate-spin" /> Thinking...
        </div>
        <Alert v-if="error && !busy" variant="destructive">
          <CircleAlert />
          <AlertTitle>Something went wrong</AlertTitle>
          <AlertDescription>
            <p>{{ error }}</p>
            <Button variant="outline" size="sm" class="mt-2" @click="retry">Retry</Button>
          </AlertDescription>
        </Alert>
      </div>
    </main>

    <div class="mx-auto w-full max-w-3xl p-4 pt-2">
      <Composer :busy="busy" @send="send" @stop="stop" />
    </div>
  </div>
</template>
