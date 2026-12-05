<script lang="ts">
  import type { ComponentRenderProps } from "@openuidev/svelte-lang";
  import { renderMarkdown } from "$lib/markdown";
  import type { TextContentSchema } from "../schemas";

  let { props }: ComponentRenderProps<typeof TextContentSchema> = $props();

  const html = $derived(renderMarkdown(props.text ?? ""));
</script>

<div data-openui="TextContent" class="prose-chat">
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- sanitized with DOMPurify -->
  {@html html}
</div>
