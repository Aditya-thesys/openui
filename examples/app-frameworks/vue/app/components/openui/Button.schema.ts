import { action } from "@openuidev/vue-lang";
import { z } from "zod/v4";

export const ButtonSchema = z.object({
  label: z.string(),
  action: action().optional(),
  variant: z.enum(["primary", "secondary", "outline"]).optional(),
});
