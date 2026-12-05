<script setup lang="ts">
import { Lightbulb } from "@lucide/vue";

defineEmits<{ send: [text: string] }>();

const starters = [
  {
    label: "Quarterly revenue dashboard",
    prompt:
      "Build a quarterly revenue dashboard for a SaaS company: KPI stats, a monthly revenue chart and a table of the top accounts.",
  },
  {
    label: "Beta sign-up form",
    prompt:
      "Create a sign-up form for our beta program with name, email, role and a short note. Name and email are required.",
  },
  {
    label: "Weather in Tokyo",
    prompt: "What's the weather in Tokyo right now?",
  },
  {
    label: "Compare Svelte, Vue and Angular",
    prompt:
      "Compare Svelte, Vue and Angular for a new web app, then suggest follow-up questions as buttons.",
  },
];
</script>

<template>
  <ul class="flex flex-wrap gap-2" aria-label="Suggestions">
    <li v-for="starter in starters" :key="starter.label">
      <button
        type="button"
        class="border-input bg-background hover:bg-accent focus-visible:ring-ring inline-flex items-center gap-1.5 rounded-[10px] border px-2.5 py-2 text-sm leading-[18px] transition-colors outline-none focus-visible:ring-2"
        @click="$emit('send', starter.prompt)"
      >
        <Lightbulb class="size-3.5 shrink-0" aria-hidden="true" />
        {{ starter.label }}
      </button>
    </li>
  </ul>
</template>
