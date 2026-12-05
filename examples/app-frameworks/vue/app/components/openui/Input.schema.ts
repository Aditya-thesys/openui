import { z } from "zod/v4";
import { rulesSchema } from "./rules";

export const InputSchema = z.object({
  name: z.string(),
  label: z.string(),
  placeholder: z.string().optional(),
  type: z.enum(["text", "email", "number", "password", "url"]).optional(),
  rules: rulesSchema,
});
