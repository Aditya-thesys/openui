<script setup lang="ts">
import { LoaderCircle } from "@lucide/vue";
</script>

<template>
  <div class="text-foreground flex items-center gap-2 text-sm" role="status">
    <LoaderCircle class="text-muted-foreground size-4 animate-spin" aria-hidden="true" />
    Working
  </div>
</template>
