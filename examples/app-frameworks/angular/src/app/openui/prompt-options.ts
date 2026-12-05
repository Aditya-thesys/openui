import type { PromptOptions } from "@openuidev/angular-lang";

/**
 * The system prompt's preamble, rules and examples. The server generates the prompt from the
 * component library plus these options (server/library.mjs). Every example writes root first.
 */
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
