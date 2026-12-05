import { z } from "zod/v4";
import { rulesSchema } from "./rules";

export const SelectSchema = z.object({
  name: z.string(),
  label: z.string(),
  options: z.array(z.string()),
  placeholder: z.string().optional(),
  rules: rulesSchema,
});
