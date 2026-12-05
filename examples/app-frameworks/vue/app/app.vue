<script setup lang="ts">
import { Chat } from "@ai-sdk/vue";
import type { ActionEvent } from "@openuidev/vue-lang";
import { DefaultChatTransport, type UIMessage } from "ai";
import { computed, nextTick, onMounted, ref, watch } from "vue";
import AssistantMessage from "@/components/chat/AssistantMessage.vue";
import ChatHeader from "@/components/chat/ChatHeader.vue";
import Composer from "@/components/chat/Composer.vue";
import ErrorBanner from "@/components/chat/ErrorBanner.vue";
import NewChatButton from "@/components/chat/NewChatButton.vue";
import StarterChips from "@/components/chat/StarterChips.vue";
import ThemeToggle from "@/components/chat/ThemeToggle.vue";
import ThinkingIndicator from "@/components/chat/ThinkingIndicator.vue";
import UserMessage from "@/components/chat/UserMessage.vue";
import { loadMessages, runChatAction, saveMessages, userDisplayText } from "@/lib/chat";

const chat = new Chat<UIMessage>({
  transport: new DefaultChatTransport({ api: "/api/chat" }),
  messages: loadMessages(),
});

const busy = computed(() => chat.status === "submitted" || chat.status === "streaming");
const lastMessage = computed(() => chat.messages[chat.messages.length - 1]);
const waitingForReply = computed(() => busy.value && lastMessage.value?.role === "user");
// The thread title: the first user message, as React's chat shows it.
const title = computed(() => {
  const first = chat.messages.find((message) => message.role === "user");
  return first ? userDisplayText(first) : "";
});

function send(text: string) {
  if (!text.trim() || busy.value) return;
  stickToBottom.value = true;
  void chat.sendMessage({ text });
}

// Buttons in the answers: continue the conversation with the click and the form values, or open a link.
function onAction(event: ActionEvent) {
  if (busy.value) return;
  runChatAction(event, send);
}

function newChat() {
  if (busy.value) void chat.stop();
  chat.messages = [];
  chat.clearError();
  saveMessages([]);
  composer.value?.focus();
}

function retry() {
  chat.clearError();
  stickToBottom.value = true;
  void chat.regenerate();
}

// Save the conversation whenever a reply finishes (or fails), so a reload restores it.
watch(
  () => chat.status,
  (status) => {
    if (status === "ready" || status === "error") saveMessages(chat.messages);
  },
);

// Follow the stream to the bottom, unless the reader scrolled up.
const scroller = ref<HTMLElement>();
const composer = ref<InstanceType<typeof Composer>>();
const stickToBottom = ref(true);

function onScroll() {
  const el = scroller.value;
  if (!el) return;
  stickToBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
}

function scrollToBottom() {
  const el = scroller.value;
  if (el && stickToBottom.value) el.scrollTop = el.scrollHeight;
}

let observer: ResizeObserver | null = null;
const content = ref<HTMLElement>();
watch(content, (el) => {
  observer?.disconnect();
  if (!el) return;
  // Charts and late children change the height after the text arrives: watch the size itself.
  observer = new ResizeObserver(scrollToBottom);
  observer.observe(el);
});

watch(
  () => chat.messages.length,
  () => nextTick(scrollToBottom),
);

onMounted(() => nextTick(scrollToBottom));
</script>

<template>
  <div class="bg-app-background flex h-dvh">
    <!-- The rail: new chat and the theme (the panel header holds them on phones). -->
    <nav class="hidden w-16 shrink-0 flex-col items-center gap-3 pt-4 md:flex" aria-label="Chat">
      <NewChatButton @new-chat="newChat" />
      <ThemeToggle />
    </nav>

    <div class="bg-background flex min-w-0 flex-1 flex-col overflow-hidden md:my-1 md:mr-1 md:rounded-2xl">
      <ChatHeader :title="title" @new-chat="newChat" />

      <main ref="scroller" class="flex-1 overflow-x-hidden overflow-y-auto" @scroll.passive="onScroll">
        <div
          v-if="chat.messages.length === 0"
          class="mx-auto flex h-full w-full max-w-[728px] flex-col items-center justify-center px-4 pb-8 text-center"
        >
          <h2 class="text-2xl font-semibold">OpenUI + Vue</h2>
          <p class="text-muted-foreground mt-2">
            Answers stream in as live UI: dashboards, charts, tables and forms.
          </p>
        </div>
        <div
          v-else
          ref="content"
          class="mx-auto flex w-full max-w-[728px] flex-col gap-8 px-4 pt-2 pb-8"
          aria-live="polite"
        >
          <template v-for="(message, i) in chat.messages" :key="message.id">
            <UserMessage v-if="message.role === 'user'" :text="userDisplayText(message)" />
            <AssistantMessage
              v-else-if="message.role === 'assistant'"
              :message="message"
              :is-streaming="busy && i === chat.messages.length - 1"
              @action="onAction"
            />
          </template>
          <ThinkingIndicator v-if="waitingForReply" />
          <ErrorBanner v-if="chat.error && !busy" :message="chat.error.message" @retry="retry" />
        </div>
      </main>

      <div class="mx-auto flex w-full max-w-[728px] flex-col gap-3 px-4 pt-2 pb-4 md:pb-5">
        <StarterChips v-if="chat.messages.length === 0" @send="send" />
        <Composer ref="composer" :busy="busy" @send="send" @stop="chat.stop()" />
      </div>
    </div>
  </div>
</template>
