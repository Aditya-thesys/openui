import { createLibrary, defineComponent } from "@openuidev/angular-lang";
import { ChartView } from "./components/chart";
import { CalloutView, StatView, TableView, TextContentView } from "./components/content";
import { ButtonView, FormView, InputView, SelectView, TextareaView } from "./components/form";
import { CardView, RowView, StackView } from "./components/layout";
import { definitions } from "./schema";

/**
 * The components the model may use: each schema and description from schema.ts (shared with the
 * server's prompt) bound to its Angular view. Built once at module scope and shared by every
 * message. defineComponent checks at compile time that each view's props accept its schema.
 */
export const library = createLibrary({
  root: "Stack",
  components: [
    defineComponent({ name: "Stack", ...definitions.Stack, component: StackView }),
    defineComponent({ name: "Row", ...definitions.Row, component: RowView }),
    defineComponent({ name: "Card", ...definitions.Card, component: CardView }),
    defineComponent({
      name: "TextContent",
      ...definitions.TextContent,
      component: TextContentView,
    }),
    defineComponent({ name: "Callout", ...definitions.Callout, component: CalloutView }),
    defineComponent({ name: "Stat", ...definitions.Stat, component: StatView }),
    defineComponent({ name: "Table", ...definitions.Table, component: TableView }),
    defineComponent({ name: "Chart", ...definitions.Chart, component: ChartView }),
    defineComponent({ name: "Form", ...definitions.Form, component: FormView }),
    defineComponent({ name: "Input", ...definitions.Input, component: InputView }),
    defineComponent({ name: "Select", ...definitions.Select, component: SelectView }),
    defineComponent({ name: "Textarea", ...definitions.Textarea, component: TextareaView }),
    defineComponent({ name: "Button", ...definitions.Button, component: ButtonView }),
  ],
});
