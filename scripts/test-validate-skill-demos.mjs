#!/usr/bin/env node

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const validator = fileURLToPath(new URL("./validate-skill-demos.mjs", import.meta.url));
const root = mkdtempSync(path.join(tmpdir(), "skill-demo-validation-"));
const skill = "agent-skills/web-design/sample";
const demo = skill + "/demo";

function write(file, content) {
  const destination = path.join(root, file);
  mkdirSync(path.dirname(destination), { recursive: true });
  writeFileSync(destination, content);
}

function validate(reference) {
  write(demo + "/index.html", `<!doctype html>
<html lang="en"><head><meta name="viewport"><title>Test</title>
<style>@media (prefers-reduced-motion: reduce) { main { opacity: 1; } }</style>
</head><body><main><h1>Test</h1><img src="${reference}"></main></body></html>`);
  return spawnSync(process.execPath, [validator], { cwd: root, encoding: "utf8" });
}

try {
  execFileSync("git", ["init", "-q"], { cwd: root });
  write(skill + "/SKILL.md", "# Sample");
  execFileSync("git", ["add", skill + "/SKILL.md"], { cwd: root });
  write(demo + "/PROMPT.md", "## Minimal prompt\n$sample\n## Recreate the demo\n## Remix prompt\n" + "sample ".repeat(120));
  // A JPEG frame header declaring a 1280 x 720 preview.
  write(demo + "/preview.jpg", Buffer.from("ffd8ffc000110802d0050003011100021100031100ffd9", "hex"));
  write(demo + "/asset.txt", "local");
  write(skill + "/demo-extra/asset.txt", "sibling");
  write(skill + "/outside.txt", "outside");
  write("DEMOS.md", "| sample |");
  write("SCREENSHOTS.md", `![Sample](${demo}/preview.jpg)\nreveal-hover-effect/demo/preview-feature.jpg`);
  write("agent-skills/web-design/reveal-hover-effect/demo/preview-feature.jpg", "");
  write("SCREENSHOTS.html", "<div data-demo=sample></div>");

  const local = validate("asset.txt");
  assert.equal(local.status, 0, local.stderr);
  for (const reference of ["../outside.txt", "../demo-extra/asset.txt"]) {
    const result = validate(reference);
    assert.equal(result.status, 1, result.stdout);
    assert.ok(result.stderr.includes("reference escapes demo folder: " + reference), result.stderr);
  }
  console.log("Demo reference containment tests passed.");
} finally {
  rmSync(root, { recursive: true, force: true });
}
