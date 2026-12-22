#!/usr/bin/env node
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const validator = fileURLToPath(new URL("./validate-skill-demos.mjs", import.meta.url));
const root = mkdtempSync(path.join(os.tmpdir(), "demo-validation-"));
try {
  const skill = path.join(root, "agent-skills", "web-design", "fixture");
  const demo = path.join(skill, "demo");
  mkdirSync(demo, { recursive: true });
  writeFileSync(path.join(skill, "SKILL.md"), "fixture");
  writeFileSync(path.join(demo, "PROMPT.md"), "fixture");
  writeFileSync(path.join(demo, "present.png"), "fixture");
  writeFileSync(path.join(demo, "index.html"), `<!doctype html><html lang="en"><meta name="viewport"><title>Fixture</title><main><h1>Fixture</h1>
    <a href="https://example.invalid/page">link</a><img src="missing.png"><img src="present.png"><img src="../outside.png">
    <style>/* prefers-reduced-motion */</style></main></html>`);
  execFileSync("git", ["init", "-q"], { cwd: root });
  execFileSync("git", ["add", "agent-skills"], { cwd: root });
  const result = spawnSync(process.execPath, [validator], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stderr, /missing referenced file: https:\/\/example\.invalid/);
  assert.match(result.stderr, /missing referenced file: missing\.png/);
  assert.doesNotMatch(result.stderr, /missing referenced file: present\.png/);
  assert.match(result.stderr, /reference escapes demo folder: \.\.\/outside\.png/);
  assert.match(result.stderr, /remote URL found; demos must be self-contained/);
  console.log("Demo reference validation tests passed.");
} finally {
  rmSync(root, { recursive: true, force: true });
}
