import type { RenderNodeResult } from "@openuidev/vue-lang";
import type { FunctionalComponent } from "vue";

/** Places what `renderNode` returns (a VNode, a list of them, a string or nothing) in a template. */
export const NodeView: FunctionalComponent<{ node: RenderNodeResult }> = (props) => props.node;
NodeView.props = ["node"];
