import DOMPurify from "dompurify";
import { marked } from "marked";

// Model output is untrusted: render its markdown, then sanitize the HTML before it reaches the DOM.

/** Block markdown (paragraphs, lists, code) for TextContent. */
export function renderMarkdown(text: string): string {
  return DOMPurify.sanitize(marked.parse(text, { async: false, gfm: true, breaks: true }));
}

/** Inline markdown (bold, italics, links, code) for one-line texts such as a Callout description. */
export function renderInlineMarkdown(text: string): string {
  return DOMPurify.sanitize(marked.parseInline(text, { async: false, gfm: true }));
}
