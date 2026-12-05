<script setup lang="ts">
import { RenderNode, type ComponentRenderProps } from "@openuidev/vue-lang";
import type { CardSchema } from "./Card.schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const p = defineProps<ComponentRenderProps<typeof CardSchema>>();
</script>

<template>
  <Card data-openui="Card" class="min-w-0 flex-1 basis-64 gap-4 rounded-xl py-4 shadow-none">
    <CardHeader class="gap-1 px-4">
      <CardTitle class="text-lg leading-tight font-semibold">{{ p.props.title }}</CardTitle>
      <CardDescription v-if="p.props.description" class="text-base">
        {{ p.props.description }}
      </CardDescription>
    </CardHeader>
    <CardContent class="flex min-w-0 flex-col gap-4 px-4">
      <RenderNode :value="p.props.children" />
    </CardContent>
  </Card>
</template>
