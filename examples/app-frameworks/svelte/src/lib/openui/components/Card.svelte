<script module lang="ts">
  import { z } from "zod/v4";
  import { schema as ButtonSchema } from "./Button.svelte";
  import { schema as CalloutSchema } from "./Callout.svelte";
  import { schema as ChartSchema } from "./Chart.svelte";
  import { schema as FormSchema } from "./Form.svelte";
  import { schema as RowSchema } from "./Row.svelte";
  import { schema as StatSchema } from "./Stat.svelte";
  import { schema as TableSchema } from "./Table.svelte";
  import { schema as TextContentSchema } from "./TextContent.svelte";

  export const schema = z.object({
    title: z.string(),
    // A getter: Card and Row can hold each other
    get children() {
      return z.array(
        z.union([
          TextContentSchema,
          CalloutSchema,
          StatSchema,
          TableSchema,
          ChartSchema,
          FormSchema,
          ButtonSchema,
          RowSchema,
        ]),
      );
    },
    description: z.string().optional(),
  });
</script>

<script lang="ts">
  import type { ComponentRenderProps } from "@openuidev/svelte-lang";
  import * as Card from "$lib/components/ui/card";

  let { props, renderNode }: ComponentRenderProps<typeof schema> = $props();
</script>

<Card.Root data-openui="Card" class="min-w-0 gap-4 rounded-[12px] border py-4 text-base shadow-none ring-0">
  <Card.Header class="gap-1 px-4">
    <Card.Title class="text-lg leading-tight font-semibold">{props.title}</Card.Title>
    {#if props.description}
      <Card.Description class="text-muted-foreground text-base">{props.description}</Card.Description>
    {/if}
  </Card.Header>
  {#if props.children?.length}
    <Card.Content class="flex min-w-0 flex-col gap-4 px-4 *:data-[openui=Button]:self-start">
      {@render renderNode(props.children)}
    </Card.Content>
  {/if}
</Card.Root>
