<script module lang="ts">
  import { z } from "zod/v4";

  export const schema = z.object({
    variant: z.enum(["info", "success", "warning", "error"]),
    title: z.string(),
    description: z.string().optional(),
  });
</script>

<script lang="ts">
  import type { ComponentRenderProps } from "@openuidev/svelte-lang";
  import CircleAlertIcon from "@lucide/svelte/icons/circle-alert";
  import CircleCheckIcon from "@lucide/svelte/icons/circle-check";
  import InfoIcon from "@lucide/svelte/icons/info";
  import TriangleAlertIcon from "@lucide/svelte/icons/triangle-alert";
  import * as Alert from "$lib/components/ui/alert";
  import { cn } from "$lib/utils";

  let { props }: ComponentRenderProps<typeof schema> = $props();

  const styles = {
    info: { icon: InfoIcon, class: "*:[svg]:text-chart-1" },
    success: { icon: CircleCheckIcon, class: "*:[svg]:text-success" },
    warning: { icon: TriangleAlertIcon, class: "*:[svg]:text-chart-3" },
    error: { icon: CircleAlertIcon, class: "*:[svg]:text-danger" },
  } as const;

  const style = $derived(styles[props.variant] ?? styles.info);
</script>

<Alert.Root
  data-openui="Callout"
  class={cn("bg-muted rounded-[12px] border px-3 py-2.5 text-base", style.class)}
  role={props.variant === "error" ? "alert" : "status"}
>
  <style.icon aria-hidden="true" />
  <Alert.Title class="text-base font-semibold">{props.title}</Alert.Title>
  {#if props.description}
    <Alert.Description class="text-muted-foreground text-base">{props.description}</Alert.Description>
  {/if}
</Alert.Root>
