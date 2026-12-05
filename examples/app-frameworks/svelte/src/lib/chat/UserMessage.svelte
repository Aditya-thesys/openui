<script lang="ts">
  import { parseMessage } from "@openuidev/svelte-lang";
  import type { ChatMessage } from "./stream";

  let { message }: { message: ChatMessage } = $props();

  // An action turn also carries a `]]>openui:context` part with the form state: show only the message
  const text = $derived(parseMessage(message.content).content);
</script>

<div data-role="user" class="bg-primary text-primary-foreground max-w-[80%] self-end rounded-lg px-3 py-2 text-sm whitespace-pre-wrap">
  {text}
</div>
