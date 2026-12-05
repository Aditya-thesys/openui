import { z } from "zod/v4";

export const ChartSchema = z.object({
  type: z.enum(["bar", "line", "area", "pie"]),
  labels: z.array(z.string()),
  series: z.array(z.object({ name: z.string(), values: z.array(z.number()) })),
  title: z.string().optional(),
});
