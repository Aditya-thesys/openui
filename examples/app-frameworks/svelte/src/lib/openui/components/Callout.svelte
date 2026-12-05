<script lang="ts">
  import type { ComponentRenderProps } from "@openuidev/svelte-lang";
  import CircleAlertIcon from "@lucide/svelte/icons/circle-alert";
  import CircleCheckIcon from "@lucide/svelte/icons/circle-check";
  import InfoIcon from "@lucide/svelte/icons/info";
  import TriangleAlertIcon from "@lucide/svelte/icons/triangle-alert";
  import * as Alert from "$lib/components/ui/alert";
  import { cn } from "$lib/utils";
  import type { CalloutSchema } from "../schemas";

  let { props }: ComponentRenderProps<typeof CalloutSchema> = $props();

  const styles = {
    info: { icon: InfoIcon, class: "border-sky-500/30 bg-sky-500/5 *:[svg]:text-sky-600 dark:*:[svg]:text-sky-400" },
    success: {
      icon: CircleCheckIcon,
      class: "border-emerald-500/30 bg-emerald-500/5 *:[svg]:text-emerald-600 dark:*:[svg]:text-emerald-400",
    },
    warning: {
      icon: TriangleAlertIcon,
      class: "border-amber-500/40 bg-amber-500/5 *:[svg]:text-amber-600 dark:*:[svg]:text-amber-400",
    },
    error: { icon: CircleAlertIcon, class: "border-destructive/40 bg-destructive/5 *:[svg]:text-destructive" },
  } as const;

  const style = $derived(styles[props.variant] ?? styles.info);
</script>

<Alert.Root data-openui="Callout" class={cn(style.class)} role={props.variant === "error" ? "alert" : "status"}>
  <style.icon aria-hidden="true" />
  <Alert.Title>{props.title}</Alert.Title>
  {#if props.description}
    <Alert.Description>{props.description}</Alert.Description>
  {/if}
</Alert.Root>
