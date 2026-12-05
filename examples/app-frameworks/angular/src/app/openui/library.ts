import { createLibrary } from "@openuidev/angular-lang";
import { Button } from "./components/button";
import { Callout } from "./components/callout";
import { Card } from "./components/card";
import { Chart } from "./components/chart";
import { Form } from "./components/form";
import { Input } from "./components/input";
import { Row } from "./components/row";
import { Select } from "./components/select";
import { Stack } from "./components/stack";
import { Stat } from "./components/stat";
import { Table } from "./components/table";
import { Textarea } from "./components/textarea";
import { TextContent } from "./components/text-content";

/**
 * The components the model may use, in prompt order. Each file under components/ binds its
 * schema (the matching .schema.ts) to its Angular view with defineComponent. Built once at
 * module scope and shared by every message.
 */
export const library = createLibrary({
  root: "Stack",
  components: [
    Stack,
    Row,
    Card,
    TextContent,
    Callout,
    Stat,
    Table,
    Chart,
    Form,
    Input,
    Select,
    Textarea,
    Button,
  ],
});
