<script lang="ts">
  import type { ComponentRenderProps } from "@openuidev/svelte-lang";
  import type { StackSchema } from "../schemas";

  let { props, renderNode }: ComponentRenderProps<typeof StackSchema> = $props();

  const gaps = { sm: "gap-2", md: "gap-4", lg: "gap-6" } as const;
</script>

<div data-openui="Stack" class="flex min-w-0 flex-col {gaps[props.gap ?? 'md']}">
  {@render renderNode(props.children)}
</div>
