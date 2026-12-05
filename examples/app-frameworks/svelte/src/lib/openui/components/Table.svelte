<script lang="ts">
  import type { ComponentRenderProps } from "@openuidev/svelte-lang";
  import * as Table from "$lib/components/ui/table";
  import type { TableSchema } from "../schemas";

  let { props }: ComponentRenderProps<typeof TableSchema> = $props();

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
<div data-openui="Table" class="min-w-0 overflow-hidden rounded-lg border">
  <Table.Root>
    {#if props.caption}
      <Table.Caption class="mb-3">{props.caption}</Table.Caption>
    {/if}
    <Table.Header class="bg-muted/50">
      <Table.Row>
        {#each props.columns ?? [] as column, i (i)}
          <Table.Head class="px-3 {numericColumns[i] ? 'text-right' : ''}">{column}</Table.Head>
        {/each}
      </Table.Row>
    </Table.Header>
    <Table.Body>
      {#each props.rows ?? [] as row, r (r)}
        <Table.Row>
          {#each row ?? [] as cell, c (c)}
            <Table.Cell class="px-3 {numericColumns[c] ? 'text-right tabular-nums' : ''} {c === 0 ? 'font-medium' : ''}">
              {cell}
            </Table.Cell>
          {/each}
        </Table.Row>
      {/each}
    </Table.Body>
  </Table.Root>
</div>
