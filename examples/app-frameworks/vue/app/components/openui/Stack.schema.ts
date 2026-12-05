import { z } from "zod/v4";
import { ButtonSchema } from "./Button.schema";
import { CalloutSchema } from "./Callout.schema";
import { CardSchema } from "./Card.schema";
import { ChartSchema } from "./Chart.schema";
import { FormSchema } from "./Form.schema";
import { RowSchema } from "./Row.schema";
import { StatSchema } from "./Stat.schema";
import { TableSchema } from "./Table.schema";
import { TextContentSchema } from "./TextContent.schema";

export const StackSchema = z.object({
  children: z.array(
    z.union([
      CardSchema,
      RowSchema,
      TextContentSchema,
      CalloutSchema,
      StatSchema,
      TableSchema,
      ChartSchema,
      FormSchema,
      ButtonSchema,
    ]),
  ),
  gap: z.enum(["sm", "md", "lg"]).optional(),
});
