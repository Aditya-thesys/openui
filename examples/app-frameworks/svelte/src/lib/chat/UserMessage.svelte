<script lang="ts">
  import type { UIMessage } from "ai";
  import { messageText } from "./message-text";

  let { message }: { message: UIMessage } = $props();

  const text = $derived(messageText(message));
</script>

<div class="flex justify-end">
  <div
    data-role="user"
    class="bg-ink text-ink-foreground max-w-[75%] rounded-[20px] px-4 py-2 text-sm leading-[21px] break-words whitespace-pre-wrap"
  >
    {text}
  </div>
</div>
