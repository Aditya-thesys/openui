import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  computed,
  effect,
  inject,
  input,
  untracked,
  viewChild,
} from "@angular/core";
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  type ChartConfiguration,
  type ChartDataset,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PieController,
  PointElement,
  Tooltip,
} from "chart.js";
import { defineComponent } from "@openuidev/angular-lang";
import type { z } from "zod/v4";
import { ThemeService } from "../../shell/theme.service";
import { chartSchema, chartSpec } from "./chart.schema";

type ChartProps = z.infer<typeof chartSchema>;

ChartJS.register(
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PieController,
  PointElement,
  Tooltip,
);

type Rgba = [number, number, number, number];

/** Resolves a CSS color (including oklch() theme variables with alpha) via a 1px canvas. */
function resolveColor(cssColor: string): Rgba {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return [128, 128, 128, 1];
  context.fillStyle = "#808080";
  context.fillStyle = cssColor;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
}

const css = ([r, g, b, a]: Rgba, alpha = a) => `rgb(${r} ${g} ${b} / ${alpha})`;

interface Palette {
  series: Rgba[];
  text: string;
  foreground: string;
  grid: string;
  surface: string;
  border: string;
}

/** Reads the chart palette and surface colors from the theme's CSS variables. */
function readPalette(): Palette {
  const styles = getComputedStyle(document.documentElement);
  const color = (name: string) => resolveColor(styles.getPropertyValue(name).trim());
  return {
    series: [1, 2, 3, 4, 5].map((i) => color(`--chart-${i}`)),
    text: css(color("--muted-foreground")),
    foreground: css(color("--popover-foreground")),
    grid: css(color("--foreground"), 0.1),
    surface: css(color("--popover")),
    border: css(color("--input")),
  };
}

@Component({
  selector: "openui-chart",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div data-openui="Chart" class="flex min-w-0 flex-col gap-2">
      @if (props().title) {
        <h4 class="text-base font-semibold">{{ props().title }}</h4>
      }
      <div class="relative h-64 w-full sm:h-72">
        <canvas #canvas role="img" [attr.aria-label]="summary()"></canvas>
      </div>
    </div>
  `,
})
export class ChartView {
  readonly props = input.required<ChartProps>();
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");
  private readonly theme = inject(ThemeService);
  private chart: ChartJS | null = null;
  private chartType: string | null = null;

  /** A text alternative for screen readers: every series with its values. */
  protected readonly summary = computed(() => {
    const { title, labels = [], series = [] } = this.props();
    const parts = (series ?? []).map(
      (s) =>
        `${s?.name ?? "Series"}: ${labels
          .map((label, i) => `${label} ${s?.values?.[i] ?? ""}`)
          .join(", ")}`,
    );
    return [title ?? "Chart", ...parts].join(". ");
  });

  constructor() {
    // Rebuild when the theme changes (colors) or the chart type changes; otherwise update in place
    // so the chart grows smoothly while the response streams.
    effect(() => {
      const props = this.props();
      const theme = this.theme.resolved();
      const canvas = this.canvas().nativeElement;
      untracked(() => this.render(canvas, props, theme));
    });
    inject(DestroyRef).onDestroy(() => this.chart?.destroy());
  }

  private lastTheme: string | null = null;

  private render(canvas: HTMLCanvasElement, props: ChartProps, theme: string): void {
    const config = this.config(props);
    if (this.chart && this.chartType === props.type && this.lastTheme === theme) {
      this.chart.data = config.data;
      this.chart.options = config.options ?? {};
      this.chart.update();
      return;
    }
    this.chart?.destroy();
    this.chart = new ChartJS(canvas, config);
    this.chartType = props.type;
    this.lastTheme = theme;
  }

  private config(props: ChartProps): ChartConfiguration {
    const palette = readPalette();
    const type = props.type ?? "bar";
    const labels = props.labels ?? [];
    const series = (props.series ?? []).filter(Boolean);
    const color = (i: number) => palette.series[i % palette.series.length];
    const isPie = type === "pie";

    const datasets: ChartDataset[] = isPie
      ? series.slice(0, 1).map((s) => ({
          label: s.name,
          data: s.values ?? [],
          backgroundColor: labels.map((_, i) => css(color(i), 1)),
          borderColor: palette.surface,
          borderWidth: 2,
        }))
      : series.map((s, i) => ({
          label: s.name,
          data: s.values ?? [],
          backgroundColor: css(color(i), type === "area" ? 0.18 : type === "line" ? 1 : 0.85),
          borderColor: css(color(i), 1),
          borderWidth: type === "bar" ? 0 : 2,
          borderRadius: type === "bar" ? 4 : 0,
          maxBarThickness: 24,
          fill: type === "area" ? "origin" : false,
          tension: 0.35,
          pointRadius: type === "bar" ? 0 : 3,
          pointHoverRadius: 5,
          pointBackgroundColor: css(color(i), 1),
        }));

    const axis = {
      ticks: { color: palette.text, font: { size: 12 } },
      grid: { color: palette.grid },
      border: { display: false, dash: [3, 3] },
    };
    return {
      type: isPie ? "pie" : type === "bar" ? "bar" : "line",
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 300 },
        interaction: { mode: isPie ? "nearest" : "index", intersect: false },
        scales: isPie
          ? {}
          : { x: { ...axis, grid: { display: false } }, y: { ...axis, beginAtZero: true } },
        plugins: {
          legend: {
            display: true,
            position: "bottom",
            labels: {
              color: palette.text,
              usePointStyle: true,
              pointStyle: "circle",
              boxWidth: 8,
              boxHeight: 8,
              padding: 16,
              font: { size: 12 },
            },
          },
          tooltip: {
            backgroundColor: palette.surface,
            titleColor: palette.foreground,
            bodyColor: palette.foreground,
            borderColor: palette.border,
            borderWidth: 1,
            padding: 10,
            cornerRadius: 8,
            boxPadding: 4,
            usePointStyle: true,
          },
        },
      },
    } as ChartConfiguration;
  }
}

export const Chart = defineComponent({ ...chartSpec, component: ChartView });
