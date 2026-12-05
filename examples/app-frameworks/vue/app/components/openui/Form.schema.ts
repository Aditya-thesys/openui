import { z } from "zod/v4";
import { ButtonSchema } from "./Button.schema";
import { InputSchema } from "./Input.schema";
import { SelectSchema } from "./Select.schema";
import { TextareaSchema } from "./Textarea.schema";

export const FormSchema = z.object({
  name: z.string(),
  fields: z.array(z.union([InputSchema, SelectSchema, TextareaSchema])),
  buttons: z.array(ButtonSchema),
});
