<script lang="ts">
  import type { ComponentRenderProps } from "@openuidev/svelte-lang";
  import * as Card from "$lib/components/ui/card";
  import type { CardSchema } from "../schemas";

  let { props, renderNode }: ComponentRenderProps<typeof CardSchema> = $props();
</script>

<Card.Root data-openui="Card" class="min-w-0 gap-4">
  <Card.Header>
    <Card.Title>{props.title}</Card.Title>
    {#if props.description}
      <Card.Description>{props.description}</Card.Description>
    {/if}
  </Card.Header>
  {#if props.children?.length}
    <Card.Content class="flex min-w-0 flex-col gap-4">
      {@render renderNode(props.children)}
    </Card.Content>
  {/if}
</Card.Root>
