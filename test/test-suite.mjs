import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import { auditWorkflow, repairWorkflow } from '../src/validator.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

// 1. Validate all 30 generated workflows score 100/100 with 0 issues
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'workflows', 'catalog.json'), 'utf8'));
assert.equal(catalog.length, 30, 'Catalog must contain 30 workflows');
for (const item of catalog) {
  const raw = fs.readFileSync(path.join(ROOT, item.relPath), 'utf8');
  const res = auditWorkflow(raw);
  assert.equal(res.ok, true, `${item.relPath} failed audit: ${JSON.stringify(res.issues)}`);
  assert.equal(res.healthScore, 100, `${item.relPath} scored ${res.healthScore} instead of 100`);
}

// 2. Verify 8 intentionally broken LLM-hallucinated fixtures are caught and cleanly repaired
const BROKEN_FIXTURES = [
  {
    name: 'markdown-fenced-trailing-commas',
    raw: 'Here is your workflow:\n```json\n{"name":"Fenced Flow","nodes":[{"name":"Start","type":"n8n-nodes-base.webhook","typeVersion":2,"position":[100,200],"parameters":{"path":"test"}},],"connections":{},}\n```'
  },
  {
    name: 'hallucinated-openai-claude-http-types',
    raw: JSON.stringify({
      name: 'Hallucinated AI Stack',
      nodes: [
        { name: 'Cron', type: 'n8n-nodes-base.cron', parameters: {} },
        { name: 'Call API', type: 'n8n-nodes-base.httpRequests', parameters: { url: 'https://api.example.com' } },
        { name: 'Ask ChatGPT', type: 'n8n-nodes-base.chatGpt', parameters: { prompt: 'Summarize' } },
        { name: 'Ask Claude', type: 'n8n-nodes-base.claude', parameters: {} }
      ],
      connections: {
        Cron: { main: [[{ node: 'Call API', type: 'main', index: 0 }]] },
        'Call API': { main: [[{ node: 'Ask ChatGPT', type: 'main', index: 0 }]] },
        'Ask ChatGPT': { main: [[{ node: 'Ask Claude', type: 'main', index: 0 }]] }
      }
    })
  },
  {
    name: 'legacy-function-node-migration',
    raw: JSON.stringify({
      name: 'Legacy Function Upgrade',
      nodes: [
        { name: 'Trigger', type: 'n8n-nodes-base.manualTrigger', typeVersion: 1, position: [0, 0], parameters: {} },
        { name: 'Transform', type: 'n8n-nodes-base.function', typeVersion: 1, position: [200, 0], parameters: { functionCode: 'return items;' } }
      ],
      connections: { Trigger: { main: [[{ node: 'Transform', type: 'main', index: 0 }]] } }
    })
  },
  {
    name: 'hardcoded-openai-and-github-secrets',
    raw: JSON.stringify({
      name: 'Leaked Secret Flow',
      nodes: [
        { name: 'Start', type: 'n8n-nodes-base.manualTrigger', typeVersion: 1, position: [100, 100], parameters: {} },
        { name: 'Call', type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: [380, 100], parameters: { authHeader: 'Bearer sk-proj-ABCDEFGHIJKLMNOPQRSTUVWXYZ1234', gh: 'ghp_1234567890ABCDEFGHIJKLMN' } }
      ],
      connections: { Start: { main: [[{ node: 'Call', type: 'main', index: 0 }]] } }
    })
  },
  {
    name: 'unprefixed-expressions',
    raw: JSON.stringify({
      name: 'Literal Braces Bug',
      nodes: [
        { name: 'Start', type: 'n8n-nodes-base.manualTrigger', typeVersion: 1, position: [100, 100], parameters: {} },
        { name: 'Slack', type: 'n8n-nodes-base.slack', typeVersion: 2.2, position: [380, 100], parameters: { text: 'New lead {{ $json.email }}' } }
      ],
      connections: { Start: { main: [[{ node: 'Slack', type: 'main', index: 0 }]] } }
    })
  },
  {
    name: 'dangling-and-case-mismatch-connections',
    raw: JSON.stringify({
      name: 'Broken Edges',
      nodes: [
        { name: 'Trigger', type: 'n8n-nodes-base.manualTrigger', typeVersion: 1, position: [100, 100], parameters: {} },
        { name: 'HTTP', type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: [380, 100], parameters: { url: 'https://example.com' } }
      ],
      connections: {
        trigger: { main: [[{ node: 'http', type: 'main', index: 0 }, { node: 'Ghost Node', type: 'main', index: 0 }]] },
        MissingSrc: { main: [[{ node: 'HTTP', type: 'main', index: 0 }]] }
      }
    })
  },
  {
    name: 'duplicate-node-names-and-overlapping-positions',
    raw: JSON.stringify({
      name: 'Duplicate Names',
      nodes: [
        { name: 'HTTP Request', type: 'n8n-nodes-base.manualTrigger', typeVersion: 1, position: [0, 0], parameters: {} },
        { name: 'HTTP Request', type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: [0, 0], parameters: { url: 'https://example.com' } }
      ],
      connections: {}
    })
  },
  {
    name: 'missing-webhook-id-and-path',
    raw: JSON.stringify({
      name: 'Broken Webhook',
      nodes: [
        { name: 'Inbound Hook', type: 'n8n-nodes-base.webhook', parameters: {} }
      ],
      connections: {}
    })
  }
];

for (const fix of BROKEN_FIXTURES) {
  const before = auditWorkflow(fix.raw);
  assert.equal(before.ok, false, `Broken fixture ${fix.name} should fail initial audit`);
  const repairedRes = repairWorkflow(fix.raw);
  assert.ok(repairedRes.repaired, `Fixture ${fix.name} returned null repaired workflow`);
  assert.ok(repairedRes.fixesApplied.length > 0, `Fixture ${fix.name} applied 0 fixes`);
  const after = auditWorkflow(repairedRes.repaired);
  assert.equal(after.ok, true, `Repaired fixture ${fix.name} still failed audit: ${JSON.stringify(after.issues)}`);
}

// Verify legacy functionCode migrated to jsCode specifically
const legacyRepaired = repairWorkflow(BROKEN_FIXTURES[2].raw).repaired;
assert.equal(legacyRepaired.nodes[1].type, 'n8n-nodes-base.code');
assert.equal(legacyRepaired.nodes[1].parameters.jsCode, 'return items;');
assert.equal(legacyRepaired.nodes[1].parameters.functionCode, undefined);

// Verify hardcoded secrets redacted
const secretRepaired = repairWorkflow(BROKEN_FIXTURES[3].raw).repaired;
assert.equal(JSON.stringify(secretRepaired).includes('sk-proj-'), false);
assert.equal(JSON.stringify(secretRepaired).includes('ghp_12345'), false);

// 3. Verify CLI exit codes & ZIP archive integrity
const cliOk = spawnSync('node', [path.join(ROOT, 'bin/n8n-fix.mjs'), 'audit', path.join(ROOT, 'workflows/free')], { encoding: 'utf8' });
assert.equal(cliOk.status, 0, `CLI audit on workflows/free failed: ${cliOk.stderr || cliOk.stdout}`);

const tmpBroken = path.join(os.tmpdir(), 'n8n-fix-broken-cli-test.json');
fs.writeFileSync(tmpBroken, BROKEN_FIXTURES[1].raw);
const cliFail = spawnSync('node', [path.join(ROOT, 'bin/n8n-fix.mjs'), 'audit', tmpBroken], { encoding: 'utf8' });
fs.rmSync(tmpBroken, { force: true });
assert.equal(cliFail.status, 1, 'CLI audit must exit 1 on broken fixture');

execFileSync('unzip', ['-tq', path.join(ROOT, 'dist/flowvault-starter-v1.0.0.zip')]);
execFileSync('unzip', ['-tq', path.join(ROOT, 'dist/flowvault-pro-v1.0.0.zip')]);

console.log('ALL_TESTS_PASSED (30/30 blueprints score 100, 8/8 broken fixtures repaired, CLI & ZIP verified)');
