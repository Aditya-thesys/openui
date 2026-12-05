<script lang="ts">
  import type { ComponentRenderProps } from "@openuidev/svelte-lang";
  import type { RowSchema } from "../schemas";

  let { props, renderNode }: ComponentRenderProps<typeof RowSchema> = $props();
</script>

<!-- Equal columns that fit the width: four tiles side by side on desktop, two per line on a phone. -->
<div data-openui="Row" class="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] gap-3">
  {@render renderNode(props.children)}
</div>
