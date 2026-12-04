import { action } from "@openuidev/svelte-lang";
import { z } from "zod";

/**
 * Prop schemas for the OpenUI components. Positional arguments in OpenUI Lang follow the
 * key order of each object, e.g. `Card(title, children, description?)`.
 * Kept apart from the .svelte files so components can type their props with `z.infer`.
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
