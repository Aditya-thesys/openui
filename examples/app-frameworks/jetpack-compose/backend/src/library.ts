/**
 * Builds the system prompt from the Android app's component library.
 *
 * openui-spec.json is exported by the app (in android-app/, `./gradlew :app:openuiExportSpec
 * -Popenui.specFile=../backend/openui-spec.json`) and committed here: it lists the app's
 * components and its get_orders tool. lang-core turns it into the same prompt React would build
 * for the same library. The examples and rules below are written with this app's own components.
 */
import type { LibrarySpec, ToolSpec } from "@openuidev/lang-core";
import { generateSystemPrompt } from "@openuidev/lang-core";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// lang-core's LibrarySpec, plus the library's tools.
type Spec = LibrarySpec & { tools?: ToolSpec[] };
const spec: Spec = JSON.parse(readFileSync(join(process.cwd(), "openui-spec.json"), "utf8"));

export function systemPrompt(): string {
  const today = new Date().toISOString().slice(0, 10);
  return generateSystemPrompt({
    library: spec,
    promptOptions: {
      tools: spec.tools ?? [],
      toolExamples: [
        `root = Card("Your orders", [list, chart, returnButton])
orders = Query("get_orders", {}, [])
list = List(@Each(orders, "o", ListRow(o.item, o.id + " · " + o.status, "$" + o.total, @OpenUrl(o.trackingUrl))))
chart = BarChart("Order totals ($)", orders.item, orders.total)
returnButton = Button("Return an item")`,
        `root = Card("Return an item", [intro, returnForm])
intro = Text("Tell us which order and why.", "caption")
returnForm = Form("return", [orderId, reason, submit])
orderId = TextField("orderId", "Order ID", "ORD-1042", {required: true})
reason = ChoiceField("reason", "Reason", ["Damaged", "Wrong item", "No longer needed"], {required: true})
submit = Button("Request return", @ToAssistant("Request a return"))`,
      ],
      additionalRules: [
        `Today is ${today}.`,
        "Use ONLY the components listed under Components. FormControl, Input, Select, SelectItem and TextContent do not exist in this app: put fields such as TextField and ChoiceField and the submit Button directly in Form's children list, Form(name, [fields..., button]).",
        "Show orders with the get_orders tool; never make up orders.",
        "Make each order's ListRow open its tracking page with @OpenUrl(o.trackingUrl).",
      ],
    },
  });
}
