import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { applyScaffoldFiles } from "../../../../lib/scaffold";
import { rejectConflictingScaffoldSelectors } from "../examples-catalog";
import { resolveOverlay } from "../overlays";
import { loadCreateCatalog, resolveCreateSelection } from "../resolve";
import { DEFAULT_TEMPLATE_KEY, loadTemplatesCatalog } from "../templates-catalog";

// Read the catalog and templates of this checkout instead of GitHub main.
const repoRoot = path.resolve(__dirname, "../../../../../../..");
const FRAMEWORK_TEMPLATES = ["svelte", "vue", "angular"];

let savedEnv: { debug?: string; sourceDir?: string };
beforeAll(() => {
  savedEnv = { debug: process.env["OPENUI_DEBUG"], sourceDir: process.env["OPENUI_SOURCE_DIR"] };
  process.env["OPENUI_DEBUG"] = "1";
  process.env["OPENUI_SOURCE_DIR"] = repoRoot;
});
afterAll(() => {
  for (const [key, value] of [
    ["OPENUI_DEBUG", savedEnv.debug],
    ["OPENUI_SOURCE_DIR", savedEnv.sourceDir],
  ] as const) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("templates catalog", () => {
  it("lists the framework templates, each with the AI SDK app as its default backend", async () => {
    const templates = await loadTemplatesCatalog();
    expect(templates.map((template) => template.key)).toEqual(
      expect.arrayContaining([DEFAULT_TEMPLATE_KEY, ...FRAMEWORK_TEMPLATES]),
    );
    for (const key of FRAMEWORK_TEMPLATES) {
      const template = templates.find((entry) => entry.key === key);
      expect(template?.overlays.map((overlay) => overlay.key)).toEqual(["vercel-ai-sdk"]);
    }
  });

  it.each(FRAMEWORK_TEMPLATES)("ships a complete %s template directory", (key) => {
    const dir = path.join(repoRoot, "templates", key);
    for (const file of ["package.json", "README.md", "gitignore", "pnpm-workspace.yaml"]) {
      expect(fs.existsSync(path.join(dir, file)), `${key}/${file}`).toBe(true);
    }
    // The CLI writes .env itself; lockfiles are regenerated after publishing.
    for (const file of [".env", "node_modules", "pnpm-lock.yaml"]) {
      expect(fs.existsSync(path.join(dir, file)), `${key}/${file}`).toBe(false);
    }
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")) as {
      scripts?: Record<string, string>;
      dependencies?: Record<string, string>;
    };
    expect(pkg.scripts?.["dev"]).toBeTruthy();
    expect(pkg.dependencies?.["@openuidev/lang-core"]).toBeTruthy();
  });
});

describe("create --template", () => {
  it("loads the requested template and skips the examples picker", async () => {
    const catalog = await loadCreateCatalog({ template: "svelte", interactive: true });
    expect(catalog.template).toBe("svelte");
    expect(catalog.examples).toEqual([]);
  });

  it("defaults to openui-cloud", async () => {
    const catalog = await loadCreateCatalog({ interactive: false });
    expect(catalog.template).toBe(DEFAULT_TEMPLATE_KEY);
  });

  it("rejects an unknown template", async () => {
    await expect(loadCreateCatalog({ template: "solid", interactive: false })).rejects.toThrow(
      /unknown template "solid"/,
    );
  });

  it("rejects --template with --example", () => {
    expect(() => rejectConflictingScaffoldSelectors({ example: "vue", template: "vue" })).toThrow(
      /--example with --template/,
    );
  });

  it("picks a template's only backend without prompting", async () => {
    const catalog = await loadCreateCatalog({ template: "vue", interactive: true });
    const selected = await resolveCreateSelection({
      examples: catalog.examples,
      overlays: catalog.templateEntry?.overlays ?? [],
      interactive: true,
    });
    expect(selected).toEqual({ kind: "overlay", overlay: "vercel-ai-sdk" });
  });

  it("keeps langgraph as the non-interactive default of openui-cloud", async () => {
    const catalog = await loadCreateCatalog({ interactive: false });
    const selected = await resolveCreateSelection({
      examples: [],
      overlays: catalog.templateEntry?.overlays ?? [],
      interactive: false,
    });
    expect(selected).toEqual({ kind: "overlay", overlay: "langgraph" });
  });
});

describe("scaffolding a framework template", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "openui-cli-test-"));
  afterAll(() => fs.rmSync(tmpRoot, { recursive: true, force: true }));

  it("requires an overlay unless the backend is the template's default", () => {
    const templateDir = path.join(repoRoot, "templates", "svelte");
    expect(resolveOverlay(templateDir, "vercel-ai-sdk", "vercel-ai-sdk")).toBeUndefined();
    expect(() => resolveOverlay(templateDir, "vercel-ai-sdk")).toThrow(/not found/);
  });

  it.each(FRAMEWORK_TEMPLATES)("copies %s as a standalone project", (key) => {
    const targetDir = path.join(tmpRoot, key);
    const overlay = applyScaffoldFiles({
      templateDir: path.join(repoRoot, "templates", key),
      targetDir,
      name: `my-${key}-app`,
      packageManager: "npm",
      backendFramework: "vercel-ai-sdk",
      baseOverlay: "vercel-ai-sdk",
    });
    expect(overlay).toBeUndefined();
    expect(fs.existsSync(path.join(targetDir, ".gitignore"))).toBe(true);
    expect(fs.existsSync(path.join(targetDir, "gitignore"))).toBe(false);
    // npm projects drop the pnpm workspace file.
    expect(fs.existsSync(path.join(targetDir, "pnpm-workspace.yaml"))).toBe(false);
    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf8")) as {
      name: string;
      dependencies: Record<string, string>;
    };
    expect(pkg.name).toBe(`my-${key}-app`);
    for (const [name, version] of Object.entries(pkg.dependencies)) {
      expect(version, name).not.toMatch(/^(workspace|link|file|catalog):/);
    }
  });
});
