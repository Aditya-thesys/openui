<script lang="ts">
  import { parseMessage } from "@openuidev/svelte-lang";
  import type { UIMessage } from "ai";

  let { message }: { message: UIMessage } = $props();

  // An action turn also carries a `]]>openui:context` part with the form state: show only the message
  const text = $derived(parseMessage(message.parts.map((part) => (part.type === "text" ? part.text : "")).join("")).content);
</script>

<div data-role="user" class="bg-primary text-primary-foreground max-w-[80%] self-end rounded-lg px-3 py-2 text-sm whitespace-pre-wrap">
  {text}
</div>
