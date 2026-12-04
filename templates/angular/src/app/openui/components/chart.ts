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
  Chart,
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
import { ThemeService } from "../../shell/theme.service";
import type { ChartProps } from "../schema";

Chart.register(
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

/** Resolves a CSS color (including oklch() theme variables) to rgb components via a 1px canvas. */
function resolveColor(cssColor: string): [number, number, number] {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return [128, 128, 128];
  context.fillStyle = "#808080";
  context.fillStyle = cssColor;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

interface Palette {
  series: [number, number, number][];
  text: string;
  foreground: string;
  grid: string;
  surface: string;
  border: string;
}

/** Reads the chart palette and surface colors from the theme's CSS variables. */
function readPalette(): Palette {
  const styles = getComputedStyle(document.documentElement);
  const value = (name: string) => styles.getPropertyValue(name).trim();
  const rgb = (name: string) => `rgb(${resolveColor(value(name)).join(" ")})`;
  const [gr, gg, gb] = resolveColor(value("--muted-foreground"));
  return {
    series: [1, 2, 3, 4, 5].map((i) => resolveColor(value(`--chart-${i}`))),
    text: rgb("--muted-foreground"),
    foreground: rgb("--popover-foreground"),
    grid: `rgb(${gr} ${gg} ${gb} / 0.15)`,
    surface: rgb("--popover"),
    border: rgb("--border"),
  };
}

const rgba = ([r, g, b]: [number, number, number], alpha = 1) => `rgb(${r} ${g} ${b} / ${alpha})`;

@Component({
  selector: "openui-chart",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div data-openui="Chart" class="flex min-w-0 flex-col gap-2">
      @if (props().title) {
        <h4 class="text-sm font-medium">{{ props().title }}</h4>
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
  private chart: Chart | null = null;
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
    this.chart = new Chart(canvas, config);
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
          backgroundColor: labels.map((_, i) => rgba(color(i))),
          borderColor: palette.surface,
          borderWidth: 2,
        }))
      : series.map((s, i) => ({
          label: s.name,
          data: s.values ?? [],
          backgroundColor: rgba(color(i), type === "area" ? 0.18 : type === "line" ? 1 : 0.85),
          borderColor: rgba(color(i)),
          borderWidth: type === "bar" ? 0 : 2,
          borderRadius: type === "bar" ? 6 : 0,
          maxBarThickness: 48,
          fill: type === "area" ? "origin" : false,
          tension: 0.35,
          pointRadius: type === "bar" ? 0 : 3,
          pointHoverRadius: 5,
          pointBackgroundColor: rgba(color(i)),
        }));

    const axis = {
      ticks: { color: palette.text, font: { size: 11 } },
      grid: { color: palette.grid },
      border: { display: false },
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
            display: isPie || series.length > 1,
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
