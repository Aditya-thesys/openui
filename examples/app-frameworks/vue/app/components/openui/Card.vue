<script setup lang="ts">
import { RenderNode, type ComponentRenderProps } from "@openuidev/vue-lang";
import type { CardSchema } from "#shared/openui/library";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const p = defineProps<ComponentRenderProps<typeof CardSchema>>();
</script>

<template>
  <Card data-openui="Card" class="min-w-0 flex-1 basis-64 gap-4 py-5">
    <CardHeader class="px-5">
      <CardTitle class="text-base">{{ p.props.title }}</CardTitle>
      <CardDescription v-if="p.props.description">{{ p.props.description }}</CardDescription>
    </CardHeader>
    <CardContent class="flex min-w-0 flex-col gap-4 px-5">
      <RenderNode :value="p.props.children" />
    </CardContent>
  </Card>
</template>
