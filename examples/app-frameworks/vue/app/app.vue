<script setup lang="ts">
import { Chat } from "@ai-sdk/vue";
import { CircleAlert, LoaderCircle, SquarePen } from "@lucide/vue";
import type { ActionEvent } from "@openuidev/vue-lang";
import { DefaultChatTransport, type UIMessage } from "ai";
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import AssistantMessage from "@/components/chat/AssistantMessage.vue";
import Composer from "@/components/chat/Composer.vue";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { runChatAction, userDisplayText } from "@/lib/chat";

const chat = new Chat<UIMessage>({ transport: new DefaultChatTransport({ api: "/api/chat" }) });

const busy = computed(() => chat.status === "submitted" || chat.status === "streaming");
const waiting = computed(() => busy.value && chat.messages.at(-1)?.role === "user");

function send(text: string) {
  if (busy.value) return;
  atBottom = true;
  void chat.sendMessage({ text });
}

function onAction(event: ActionEvent) {
  if (!busy.value) runChatAction(event, send);
}

function newChat() {
  if (busy.value) void chat.stop();
  chat.messages = [];
  chat.clearError();
}

function retry() {
  chat.clearError();
  void chat.regenerate();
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
        <p v-if="chat.messages.length === 0" class="text-muted-foreground pt-16 text-center">
          Ask for a dashboard, a chart, a table or a form.
        </p>
        <template v-for="(message, i) in chat.messages" :key="message.id">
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
            :is-streaming="busy && i === chat.messages.length - 1"
            @action="onAction"
          />
        </template>
        <div v-if="waiting" class="text-muted-foreground flex items-center gap-2 text-sm" role="status">
          <LoaderCircle class="size-4 animate-spin" /> Thinking...
        </div>
        <Alert v-if="chat.error && !busy" variant="destructive">
          <CircleAlert />
          <AlertTitle>Something went wrong</AlertTitle>
          <AlertDescription>
            <p>{{ chat.error.message }}</p>
            <Button variant="outline" size="sm" class="mt-2" @click="retry">Retry</Button>
          </AlertDescription>
        </Alert>
      </div>
    </main>

    <div class="mx-auto w-full max-w-3xl p-4 pt-2">
      <Composer :busy="busy" @send="send" @stop="chat.stop()" />
    </div>
  </div>
</template>
