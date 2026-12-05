import { z } from "zod/v4";
import { ButtonSchema } from "./Button.schema";
import { CalloutSchema } from "./Callout.schema";
import { CardSchema } from "./Card.schema";
import { StatSchema } from "./Stat.schema";

// Row and Card nest each other: children is a getter, so zod resolves it lazily.
export const RowSchema = z.object({
  get children() {
    return z.array(z.union([StatSchema, ButtonSchema, CardSchema, CalloutSchema]));
  },
});
