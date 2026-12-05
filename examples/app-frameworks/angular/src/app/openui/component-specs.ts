import { buttonSpec } from "./components/button.schema.ts";
import { calloutSpec } from "./components/callout.schema.ts";
import { cardSpec } from "./components/card.schema.ts";
import { chartSpec } from "./components/chart.schema.ts";
import { formSpec } from "./components/form.schema.ts";
import { inputSpec } from "./components/input.schema.ts";
import { rowSpec } from "./components/row.schema.ts";
import { selectSpec } from "./components/select.schema.ts";
import { stackSpec } from "./components/stack.schema.ts";
import { statSpec } from "./components/stat.schema.ts";
import { tableSpec } from "./components/table.schema.ts";
import { textareaSpec } from "./components/textarea.schema.ts";
import { textContentSpec } from "./components/text-content.schema.ts";

/**
 * Name, description and props schema of every component, in prompt order. library.ts binds each
 * to its Angular view; the server (plain Node, no Angular compiler) builds the prompt from these.
 */
export const componentSpecs = [
  stackSpec,
  rowSpec,
  cardSpec,
  textContentSpec,
  calloutSpec,
  statSpec,
  tableSpec,
  chartSpec,
  formSpec,
  inputSpec,
  selectSpec,
  textareaSpec,
  buttonSpec,
];
