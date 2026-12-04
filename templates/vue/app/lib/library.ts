import { createOpenUILibrary } from "#shared/openui/library";
import Button from "@/components/openui/Button.vue";
import Callout from "@/components/openui/Callout.vue";
import Card from "@/components/openui/Card.vue";
import Chart from "@/components/openui/Chart.vue";
import Form from "@/components/openui/Form.vue";
import Input from "@/components/openui/Input.vue";
import Row from "@/components/openui/Row.vue";
import Select from "@/components/openui/Select.vue";
import Stack from "@/components/openui/Stack.vue";
import Stat from "@/components/openui/Stat.vue";
import Table from "@/components/openui/Table.vue";
import Textarea from "@/components/openui/Textarea.vue";
import TextContent from "@/components/openui/TextContent.vue";

/** The library the Renderer uses: the shared definitions with their Vue views. Built once. */
export const library = createOpenUILibrary({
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
});
