import { z } from "zod/v4";

export const TextContentSchema = z.object({
  text: z.string(),
});
