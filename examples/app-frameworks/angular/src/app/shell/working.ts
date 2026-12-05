import { ChangeDetectionStrategy, Component } from "@angular/core";
import { HlmSpinner } from "@spartan-ng/helm/spinner";

/** Shown at the assistant's place until the first token arrives. */
@Component({
  selector: "app-working",
  imports: [HlmSpinner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "flex items-center gap-2 text-sm", role: "status" },
  template: `<hlm-spinner class="text-muted-foreground text-[16px]" aria-hidden="true" />Working`,
})
export class Working {}
