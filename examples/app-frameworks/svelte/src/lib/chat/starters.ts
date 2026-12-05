export interface Starter {
  title: string;
  prompt: string;
}

/** Shown as chips above the composer while the thread is empty. */
export const starters: Starter[] = [
  {
    title: "Quarterly revenue dashboard",
    prompt:
      "Build a quarterly revenue dashboard for a SaaS company: KPI stats, a revenue chart by quarter and a table by region.",
  },
  {
    title: "Beta sign-up form",
    prompt: "Create a beta sign-up form with name, email, role and a short note on what they want to build.",
  },
  {
    title: "Weather in Tokyo",
    prompt: "What's the weather in Tokyo right now?",
  },
  {
    title: "Compare Svelte, Vue and Angular",
    prompt: "Compare Svelte, Vue and Angular for a new web app.",
  },
];
