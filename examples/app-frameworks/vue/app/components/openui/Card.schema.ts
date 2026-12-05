import { z } from "zod/v4";
import { ButtonSchema } from "./Button.schema";
import { CalloutSchema } from "./Callout.schema";
import { ChartSchema } from "./Chart.schema";
import { FormSchema } from "./Form.schema";
import { RowSchema } from "./Row.schema";
import { StatSchema } from "./Stat.schema";
import { TableSchema } from "./Table.schema";
import { TextContentSchema } from "./TextContent.schema";

// Card and Row nest each other: children is a getter, so zod resolves it lazily.
export const CardSchema = z.object({
  title: z.string(),
  get children() {
    return z.array(
      z.union([
        TextContentSchema,
        CalloutSchema,
        StatSchema,
        TableSchema,
        ChartSchema,
        FormSchema,
        ButtonSchema,
        RowSchema,
      ]),
    );
  },
  description: z.string().optional(),
});
