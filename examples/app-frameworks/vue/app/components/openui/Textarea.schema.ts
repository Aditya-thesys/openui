import { z } from "zod/v4";
import { rulesSchema } from "./rules";

export const TextareaSchema = z.object({
  name: z.string(),
  label: z.string(),
  placeholder: z.string().optional(),
  rules: rulesSchema,
});
