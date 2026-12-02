#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { auditWorkflow, repairWorkflow } from '../src/validator.mjs';

function collectJsonFiles(target) {
  const abs = path.resolve(target);
  const stat = fs.statSync(abs);
  if (stat.isFile()) return [abs];
  const out = [];
  for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
    const full = path.join(abs, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectJsonFiles(full));
    } else if (entry.name.endsWith('.json') && entry.name !== 'catalog.json' && entry.name !== 'package.json') {
      out.push(full);
    }
  }
  return out.sort();
}

const args = process.argv.slice(2);
const cmd = args[0];

if (!cmd || cmd === '--help' || cmd === '-h') {
  console.log('Usage:\n  n8n-fix audit <file-or-dir>\n  n8n-fix repair <file> [--out <output.json>]');
  process.exit(0);
}

if (cmd === 'audit') {
  const target = args[1] || '.';
  const files = collectJsonFiles(target);
  if (files.length === 0) {
    console.error('No workflow JSON files found at:', target);
    process.exit(1);
  }
  let hasError = false;
  for (const file of files) {
    const raw = fs.readFileSync(file, 'utf8');
    const res = auditWorkflow(raw);
    const rel = path.relative(process.cwd(), file) || file;
    console.log(`[${res.ok ? 'PASS' : 'FAIL'}] ${rel} — score ${res.healthScore}/100 (nodes=${res.stats.executableNodes}, edges=${res.stats.edgeCount}, issues=${res.issues.length})`);
    for (const iss of res.issues) {
      console.log(`   - [${iss.severity.toUpperCase()}] (${iss.code}) ${iss.node}: ${iss.message}`);
    }
    if (!res.ok) hasError = true;
  }
  process.exit(hasError ? 1 : 0);
}

if (cmd === 'repair') {
  const file = args[1];
  if (!file) {
    console.error('Missing input file. Usage: n8n-fix repair <file> [--out <output.json>]');
    process.exit(1);
  }
  const outIdx = args.indexOf('--out');
  const outPath = outIdx !== -1 ? args[outIdx + 1] : null;
  const raw = fs.readFileSync(path.resolve(file), 'utf8');
  const res = repairWorkflow(raw);
  if (!res.repaired) {
    console.error('Could not parse workflow JSON:', res.issues);
    process.exit(1);
  }
  const formatted = JSON.stringify(res.repaired, null, 2) + '\n';
  if (outPath) {
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(path.resolve(outPath), formatted);
    console.log(`Repaired workflow written to ${outPath} (${res.fixesApplied.length} fix(es), pre-repair score ${res.healthScore}/100).`);
  } else {
    process.stdout.write(formatted);
  }
  process.exit(0);
}

console.error(`Unknown command "${cmd}". Run "n8n-fix --help".`);
process.exit(1);
