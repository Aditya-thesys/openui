<script lang="ts">
  import { Renderer, type ActionEvent, type OpenUIError } from "@openuidev/svelte-lang";
  import type { UIMessage } from "ai";
  import { library } from "$lib/openui/library";
  import ThinkingIndicator from "./ThinkingIndicator.svelte";
  import ToolCall from "./ToolCall.svelte";

  let {
    message,
    isStreaming,
    onAction,
  }: { message: UIMessage; isStreaming: boolean; onAction: (event: ActionEvent) => void } = $props();

  const text = $derived(
    message.parts
      .filter((part) => part.type === "text")
      .map((part) => part.text)
      .join(""),
  );

  interface ToolCallView {
    id: string;
    name: string;
    state: string;
    input: unknown;
    output: unknown;
    errorText?: string;
  }

  // Static tools are `tool-<name>` parts, dynamic tools carry their name
  const toolCalls = $derived(
    message.parts.flatMap((part): ToolCallView[] => {
      if (part.type !== "dynamic-tool" && !part.type.startsWith("tool-")) return [];
      const call = part as {
        type: string;
        toolName?: string;
        toolCallId: string;
        state: string;
        input?: unknown;
        output?: unknown;
        errorText?: string;
      };
      return [
        {
          id: call.toolCallId,
          name: call.toolName ?? call.type.slice("tool-".length),
          state: call.state,
          input: call.input,
          output: call.output,
          errorText: call.errorText,
        },
      ];
    }),
  );

  // Parse and render problems are logged, not shown: the renderer keeps the last good output.
  function onError(errors: OpenUIError[]) {
    if (errors.length && !isStreaming) console.warn("OpenUI errors", errors);
  }
</script>

<div data-role="assistant" class="flex min-w-0 flex-col gap-4">
  {#each toolCalls as call (call.id)}
    <ToolCall name={call.name} state={call.state} input={call.input} output={call.output} errorText={call.errorText} />
  {/each}
  {#if text.trim()}
    <div class="min-w-0" data-openui-message>
      <Renderer response={text} {library} {isStreaming} {onAction} {onError} />
    </div>
  {:else if isStreaming}
    <ThinkingIndicator />
  {/if}
</div>
