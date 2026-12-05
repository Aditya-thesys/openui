<script lang="ts">
  import MonitorIcon from "@lucide/svelte/icons/monitor";
  import MoonIcon from "@lucide/svelte/icons/moon";
  import SunIcon from "@lucide/svelte/icons/sun";
  import { buttonVariants } from "$lib/components/ui/button";
  import * as DropdownMenu from "$lib/components/ui/dropdown-menu";
  import { theme, type Theme } from "$lib/theme.svelte";

  const options: { value: Theme; label: string; icon: typeof SunIcon }[] = [
    { value: "light", label: "Light", icon: SunIcon },
    { value: "dark", label: "Dark", icon: MoonIcon },
    { value: "system", label: "System", icon: MonitorIcon },
  ];
</script>

<DropdownMenu.Root>
  <DropdownMenu.Trigger class={buttonVariants({ variant: "ghost", size: "icon-sm", class: "rounded-full" })} aria-label="Change theme">
    <SunIcon class="size-4 dark:hidden" />
    <MoonIcon class="hidden size-4 dark:block" />
  </DropdownMenu.Trigger>
  <DropdownMenu.Content align="end" class="w-36">
    <DropdownMenu.RadioGroup bind:value={() => theme.value, (next) => theme.set(next as Theme)}>
      {#each options as option (option.value)}
        <DropdownMenu.RadioItem value={option.value}>
          <option.icon class="size-4" />
          {option.label}
        </DropdownMenu.RadioItem>
      {/each}
    </DropdownMenu.RadioGroup>
  </DropdownMenu.Content>
</DropdownMenu.Root>
