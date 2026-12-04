import { action, createLibrary, defineComponent, type PromptOptions } from "@openuidev/vue-lang";
import type { Component } from "vue";
import { z } from "zod";

/**
 * The OpenUI component library: names, props and descriptions, shared with the Svelte and Angular
 * examples so the prompts match. The browser builds it with the Vue views (app/lib/library.ts);
 * the chat route builds it with empty views, because it only needs the system prompt and the
 * server cannot import `.vue` files.
 */

/**
 * Prop schemas for the OpenUI components. Positional arguments in OpenUI Lang follow the
 * key order of each object, e.g. `Card(title, children, description?)`.
 * Kept apart from the .vue files so views can type their props with `z.infer`.
 */

/** Validation rules for form fields, e.g. { required: true, email: true, minLength: 5 }. */
export const rulesSchema = z
  .object({
    required: z.boolean().optional(),
    email: z.boolean().optional(),
    url: z.boolean().optional(),
    numeric: z.boolean().optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    minLength: z.number().optional(),
    maxLength: z.number().optional(),
    pattern: z.string().optional(),
  })
  .optional();

export const TextContentSchema = z.object({
  text: z.string(),
});

export const CalloutSchema = z.object({
  variant: z.enum(["info", "success", "warning", "error"]),
  title: z.string(),
  description: z.string().optional(),
});

export const StatSchema = z.object({
  label: z.string(),
  value: z.string(),
  change: z.string().optional(),
  trend: z.enum(["up", "down", "neutral"]).optional(),
});

export const TableSchema = z.object({
  columns: z.array(z.string()),
  rows: z.array(z.array(z.union([z.string(), z.number()]))),
  caption: z.string().optional(),
});

export const ChartSchema = z.object({
  type: z.enum(["bar", "line", "area", "pie"]),
  labels: z.array(z.string()),
  series: z.array(z.object({ name: z.string(), values: z.array(z.number()) })),
  title: z.string().optional(),
});

export const InputSchema = z.object({
  name: z.string(),
  label: z.string(),
  placeholder: z.string().optional(),
  type: z.enum(["text", "email", "number", "password", "url"]).optional(),
  rules: rulesSchema,
});

export const SelectSchema = z.object({
  name: z.string(),
  label: z.string(),
  options: z.array(z.string()),
  placeholder: z.string().optional(),
  rules: rulesSchema,
});

export const TextareaSchema = z.object({
  name: z.string(),
  label: z.string(),
  placeholder: z.string().optional(),
  rules: rulesSchema,
});

export const ButtonSchema = z.object({
  label: z.string(),
  action: action().optional(),
  variant: z.enum(["primary", "secondary", "outline"]).optional(),
});

// Form fields and buttons
export const FormSchema = z.object({
  name: z.string(),
  fields: z.array(z.union([InputSchema, SelectSchema, TextareaSchema])),
  buttons: z.array(ButtonSchema),
});

// Containers. Card and Row nest each other, so their children are getters (zod recursion).
export const RowSchema = z.object({
  get children() {
    return z.array(z.union([StatSchema, ButtonSchema, CardSchema, CalloutSchema]));
  },
});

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

export type StackProps = z.infer<typeof StackSchema>;
export type RowProps = z.infer<typeof RowSchema>;
export type CardProps = z.infer<typeof CardSchema>;
export type TextContentProps = z.infer<typeof TextContentSchema>;
export type CalloutProps = z.infer<typeof CalloutSchema>;
export type StatProps = z.infer<typeof StatSchema>;
export type TableProps = z.infer<typeof TableSchema>;
export type ChartProps = z.infer<typeof ChartSchema>;
export type InputProps = z.infer<typeof InputSchema>;
export type SelectProps = z.infer<typeof SelectSchema>;
export type TextareaProps = z.infer<typeof TextareaSchema>;
export type ButtonProps = z.infer<typeof ButtonSchema>;
export type FormProps = z.infer<typeof FormSchema>;

export const componentNames = [
  "Stack",
  "Row",
  "Card",
  "TextContent",
  "Callout",
  "Stat",
  "Table",
  "Chart",
  "Form",
  "Input",
  "Select",
  "Textarea",
  "Button",
] as const;

export type ComponentName = (typeof componentNames)[number];

/** The Vue view for each component. */
export type OpenUIViews = Record<ComponentName, Component>;

export function createOpenUILibrary(views: OpenUIViews) {
  return createLibrary({
    root: "Stack",
    components: [
      defineComponent({
        name: "Stack",
        props: StackSchema,
        description: "Vertical layout. Use as the root of every response. gap: sm, md (default) or lg.",
        component: views.Stack,
      }),
      defineComponent({
        name: "Row",
        props: RowSchema,
        description: "Horizontal layout that wraps on small screens. Use it to place Stat tiles, Buttons or Cards side by side.",
        component: views.Row,
      }),
      defineComponent({
        name: "Card",
        props: CardSchema,
        description: "A titled card that groups related content, with an optional description under the title.",
        component: views.Card,
      }),
      defineComponent({
        name: "TextContent",
        props: TextContentSchema,
        description: "A block of text. Supports markdown: bold, italics, lists, links and inline code.",
        component: views.TextContent,
      }),
      defineComponent({
        name: "Callout",
        props: CalloutSchema,
        description: "A highlighted message for tips, results, warnings or errors.",
        component: views.Callout,
      }),
      defineComponent({
        name: "Stat",
        props: StatSchema,
        description: "A KPI tile: a label, a big value, and an optional change such as \"+12%\" with its trend.",
        component: views.Stat,
      }),
      defineComponent({
        name: "Table",
        props: TableSchema,
        description: "A data table. Every row has one cell per column.",
        component: views.Table,
      }),
      defineComponent({
        name: "Chart",
        props: ChartSchema,
        description:
          "A chart. bar compares categories, line and area show trends, pie shows parts of a whole (one series). Each series has one value per label.",
        component: views.Chart,
      }),
      defineComponent({
        name: "Form",
        props: FormSchema,
        description: "A form with input fields and its buttons. The name identifies the form in the submitted data.",
        component: views.Form,
      }),
      defineComponent({
        name: "Input",
        props: InputSchema,
        description: "A single-line text field inside a Form.",
        component: views.Input,
      }),
      defineComponent({
        name: "Select",
        props: SelectSchema,
        description: "A dropdown to pick one of the options, inside a Form.",
        component: views.Select,
      }),
      defineComponent({
        name: "Textarea",
        props: TextareaSchema,
        description: "A multi-line text field inside a Form.",
        component: views.Textarea,
      }),
      defineComponent({
        name: "Button",
        props: ButtonSchema,
        description:
          "A button that runs its action. Without an action it sends its label to the assistant. A primary button in a Form validates the form first.",
        component: views.Button,
      }),
    ],
  });
}

export const promptOptions: PromptOptions = {
  preamble:
    "You are a helpful assistant that answers with interactive UI. Every reply is an OpenUI Lang program: use cards, stats, tables, charts and forms to make answers easy to scan, and keep the text short.",
  additionalRules: [
    "Always use Stack as the root and write root = Stack(...) first.",
    "Group related content in Cards with clear titles.",
    "Put Stat tiles and Buttons side by side in a Row.",
    "Chart labels and every series' values must have the same length.",
    "In forms, every field has a name and a label; required fields use rules, e.g. {required: true}.",
    'End with 2 or 3 follow-up suggestions as Buttons with @ToAssistant("...") in a Row.',
    "Use the tools for weather, stock prices and web searches instead of guessing.",
  ],
  examples: [
    `User: How did sales do last month?

root = Stack([kpis, trend, followUps])
kpis = Row([s1, s2, s3])
s1 = Stat("Revenue", "$48.2k", "+12%", "up")
s2 = Stat("Orders", "1,284", "+4%", "up")
s3 = Stat("Refunds", "23", "-8%", "down")
trend = Card("Weekly revenue", [chart])
chart = Chart("bar", ["W1", "W2", "W3", "W4"], [{name: "Revenue", values: [10.1, 11.4, 12.3, 14.4]}])
followUps = Row([b1, b2])
b1 = Button("Break down by region", @ToAssistant("Break down last month's sales by region"), "outline")
b2 = Button("Compare with last year", @ToAssistant("Compare last month's sales with the same month last year"), "outline")`,
    `User: I want to book a demo

root = Stack([card])
card = Card("Book a demo", [form], "We will get back to you within one business day.")
form = Form("demo", [name, email, size, notes], [submit])
name = Input("name", "Full name", "Ada Lovelace", "text", {required: true})
email = Input("email", "Work email", "ada@company.com", "email", {required: true, email: true})
size = Select("size", "Team size", ["1-10", "11-50", "51-200", "200+"], "Pick one", {required: true})
notes = Textarea("notes", "What would you like to see?", "Optional")
submit = Button("Request demo", @ToAssistant("Book a demo with these details"), "primary")`,
    `User: What is the difference between REST and GraphQL?

root = Stack([intro, compare, tip, followUps])
intro = TextContent("Both are ways to build APIs. **REST** exposes resources at fixed URLs; **GraphQL** exposes one endpoint where the client asks for exactly the fields it needs.")
compare = Card("At a glance", [table])
table = Table(["", "REST", "GraphQL"], [["Endpoints", "Many", "One"], ["Over-fetching", "Common", "Rare"], ["Caching", "HTTP caching", "Needs a client cache"]])
tip = Callout("info", "Rule of thumb", "Pick REST for simple public APIs and GraphQL when many clients need different shapes of the same data.")
followUps = Row([b1, b2])
b1 = Button("Show a GraphQL query", @ToAssistant("Show me an example GraphQL query"), "outline")
b2 = Button("When to avoid GraphQL", @ToAssistant("When should I avoid GraphQL?"), "outline")`,
  ],
};
