<script module lang="ts">
  import { z } from "zod/v4";

  export const schema = z.object({
    columns: z.array(z.string()),
    rows: z.array(z.array(z.union([z.string(), z.number()]))),
    caption: z.string().optional(),
  });
</script>

<script lang="ts">
  import type { ComponentRenderProps } from "@openuidev/svelte-lang";
  import * as Table from "$lib/components/ui/table";

  let { props }: ComponentRenderProps<typeof schema> = $props();

  const isNumeric = (value: unknown) =>
    typeof value === "number" || (typeof value === "string" && /^[-+$€£]?[\d,.]+[%kKmMbB]?$/.test(value.trim()));
  // Right-align a column when all of its cells are numbers
  const numericColumns = $derived(
    (props.columns ?? []).map((_, c) => {
      const cells = (props.rows ?? []).map((row) => row?.[c]).filter((v) => v !== undefined && v !== "");
      return cells.length > 0 && cells.every(isNumeric);
    }),
  );
</script>

<!-- The table scrolls inside its own box, so wide tables never widen the page. -->
<div data-openui="Table" class="min-w-0 overflow-hidden rounded-[12px] border">
  <Table.Root class="text-base">
    {#if props.caption}
      <Table.Caption class="text-muted-foreground mb-3 text-sm">{props.caption}</Table.Caption>
    {/if}
    <Table.Header>
      <Table.Row class="hover:bg-transparent">
        {#each props.columns ?? [] as column, i (i)}
          <Table.Head class="text-muted-foreground h-10 px-3 text-sm font-normal {numericColumns[i] ? 'text-right' : ''}">
            {column}
          </Table.Head>
        {/each}
      </Table.Row>
    </Table.Header>
    <Table.Body>
      {#each props.rows ?? [] as row, r (r)}
        <Table.Row>
          {#each row ?? [] as cell, c (c)}
            <Table.Cell class="px-3 py-2.5 {numericColumns[c] ? 'text-right tabular-nums' : ''}">
              {cell}
            </Table.Cell>
          {/each}
        </Table.Row>
      {/each}
    </Table.Body>
  </Table.Root>
</div>
