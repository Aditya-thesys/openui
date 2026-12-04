export interface Starter {
  title: string;
  description: string;
  prompt: string;
}

export const starters: Starter[] = [
  {
    title: "Quarterly revenue dashboard",
    description: "Stats, a chart and a table",
    prompt:
      "Build a quarterly revenue dashboard for a SaaS company: KPI stats, a revenue chart by quarter and a table by region.",
  },
  {
    title: "Beta sign-up form",
    description: "A form with validation",
    prompt: "Create a beta sign-up form with name, email, role and a short note on what they want to build.",
  },
  {
    title: "Weather in Tokyo",
    description: "Calls a tool",
    prompt: "What's the weather in Tokyo right now?",
  },
  {
    title: "Compare Svelte, Vue and Angular",
    description: "Cards, a table and follow-ups",
    prompt: "Compare Svelte, Vue and Angular for a new web app.",
  },
];
