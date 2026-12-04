<script setup lang="ts">
import { ChartColumn, ClipboardList, CloudSun, Layers } from "@lucide/vue";
import AppLogo from "./AppLogo.vue";

defineEmits<{ send: [text: string] }>();

const starters = [
  {
    title: "Quarterly revenue dashboard",
    description: "Stats, a trend chart and a table",
    prompt:
      "Build a quarterly revenue dashboard for a SaaS company: KPI stats, a monthly revenue chart and a table of the top accounts.",
    icon: ChartColumn,
  },
  {
    title: "Beta sign-up form",
    description: "A form with validation",
    prompt:
      "Create a sign-up form for our beta program with name, email, role and a short note. Name and email are required.",
    icon: ClipboardList,
  },
  {
    title: "Weather in Tokyo",
    description: "Calls a tool for live data",
    prompt: "What's the weather in Tokyo right now?",
    icon: CloudSun,
  },
  {
    title: "Compare Svelte, Vue and Angular",
    description: "Cards, a table and follow-ups",
    prompt:
      "Compare Svelte, Vue and Angular for a new web app, then suggest follow-up questions as buttons.",
    icon: Layers,
  },
];
</script>

<template>
  <div class="mx-auto flex w-full max-w-3xl flex-col items-center px-4 pt-10 pb-6 sm:pt-20">
    <AppLogo />
    <h2 class="mt-4 text-center text-2xl font-semibold tracking-tight sm:text-3xl">
      What should we build?
    </h2>
    <p class="text-muted-foreground mt-2 max-w-md text-center text-sm">
      Answers arrive as live UI: dashboards, charts, tables and forms, rendered by
      <code class="bg-muted rounded px-1 py-0.5 text-xs">@openuidev/vue-lang</code> while they stream.
    </p>
    <ul class="mt-8 grid w-full gap-3 sm:grid-cols-2">
      <li v-for="starter in starters" :key="starter.title">
        <button
          type="button"
          class="group bg-card hover:bg-accent/60 focus-visible:ring-ring/50 flex h-full w-full items-start gap-3 rounded-xl border p-4 text-left shadow-xs transition-colors outline-none focus-visible:ring-3"
          @click="$emit('send', starter.prompt)"
        >
          <span
            class="bg-muted text-muted-foreground group-hover:text-foreground flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors"
          >
            <component :is="starter.icon" class="size-4.5" aria-hidden="true" />
          </span>
          <span class="flex min-w-0 flex-col">
            <span class="text-sm font-medium">{{ starter.title }}</span>
            <span class="text-muted-foreground text-xs">{{ starter.description }}</span>
          </span>
        </button>
      </li>
    </ul>
  </div>
</template>
