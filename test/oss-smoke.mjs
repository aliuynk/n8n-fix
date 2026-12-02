import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { auditWorkflow, repairWorkflow } from "../src/validator.mjs";
const freeDir = path.resolve("./workflows/free");
const files = fs.readdirSync(freeDir).filter(f => f.endsWith(".json"));
assert.equal(files.length, 5);
for (const f of files) {
  const res = auditWorkflow(fs.readFileSync(path.join(freeDir, f), "utf8"));
  assert.equal(res.ok, true);
  assert.equal(res.healthScore, 100);
}
const broken = JSON.stringify({ name: "AI Broken", nodes: [{ name: "Hook", type: "n8n-nodes-base.webhook", parameters: {} }, { name: "GPT", type: "n8n-nodes-base.chatGpt", parameters: { prompt: "Hi {{ $json.name }}" } }], connections: { Hook: { main: [[{ node: "GPT", type: "main", index: 0 }]] } } });
assert.equal(auditWorkflow(broken).ok, false);
const fixed = repairWorkflow(broken);
assert.equal(auditWorkflow(fixed.repaired).ok, true);
console.log("OSS_SMOKE_OK");
