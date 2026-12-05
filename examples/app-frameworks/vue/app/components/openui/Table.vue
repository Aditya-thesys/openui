<script setup lang="ts">
import type { ComponentRenderProps } from "@openuidev/vue-lang";
import type { TableSchema } from "./Table.schema";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const p = defineProps<ComponentRenderProps<typeof TableSchema>>();
const isNumeric = (cell: unknown) => typeof cell === "number";
const format = (cell: unknown) =>
  typeof cell === "number" ? cell.toLocaleString() : String(cell ?? "");
</script>

<template>
  <div data-openui="Table" class="min-w-0 overflow-hidden rounded-xl border">
    <Table>
      <TableCaption v-if="p.props.caption" class="mb-3">{{ p.props.caption }}</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead
            v-for="(column, i) in p.props.columns ?? []"
            :key="i"
            class="text-muted-foreground px-3 text-sm font-normal"
          >
            {{ column }}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="(row, r) in p.props.rows ?? []" :key="r">
          <TableCell
            v-for="(cell, c) in row ?? []"
            :key="c"
            class="px-3"
            :class="isNumeric(cell) ? 'text-right tabular-nums' : 'min-w-32 whitespace-normal'"
          >
            {{ format(cell) }}
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </div>
</template>
