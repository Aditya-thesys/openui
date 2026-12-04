<script setup lang="ts">
import { CircleAlert, RotateCcw } from "@lucide/vue";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

defineProps<{ message: string }>();
defineEmits<{ retry: [] }>();
</script>

<template>
  <Alert variant="destructive" class="border-destructive/40 bg-destructive/5" role="alert">
    <CircleAlert aria-hidden="true" />
    <AlertTitle>Something went wrong</AlertTitle>
    <AlertDescription class="flex flex-col gap-3">
      <p class="break-words">{{ message }}</p>
      <Button variant="outline" size="sm" class="w-fit" @click="$emit('retry')">
        <RotateCcw aria-hidden="true" />
        Retry
      </Button>
    </AlertDescription>
  </Alert>
</template>
