<script lang="ts">
  import { parseMessage } from "@openuidev/svelte-lang";
  import type { UIMessage } from "ai";

  let { message }: { message: UIMessage } = $props();

  // Show only the content line: an action turn also carries a `]]>openui:context` part with form data
  const text = $derived(
    parseMessage(
      message.parts
        .filter((part) => part.type === "text")
        .map((part) => part.text)
        .join(""),
    ).content,
  );
</script>

<div class="flex justify-end">
  <div
    data-role="user"
    class="bg-primary text-primary-foreground max-w-[85%] rounded-2xl rounded-br-md px-4 py-2.5 text-sm break-words whitespace-pre-wrap"
  >
    {text}
  </div>
</div>
