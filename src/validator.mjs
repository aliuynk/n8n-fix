import { OFFICIAL_NODES, HALLUCINATED_ALIASES, SECRET_PATTERNS } from './node-registry.mjs';

function makeUuid() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function stripTrailingCommas(jsonText) {
  let out = '';
  let inString = false;
  let escaped = false;
  for (let i = 0; i < jsonText.length; i++) {
    const ch = jsonText[i];
    if (inString) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }
    if (ch === ',') {
      let j = i + 1;
      while (j < jsonText.length && /\s/.test(jsonText[j])) j++;
      if (jsonText[j] === '}' || jsonText[j] === ']') {
        continue;
      }
    }
    out += ch;
  }
  return out;
}

export function parseWorkflowInput(input) {
  if (input && typeof input === 'object' && !Array.isArray(input)) {
    return { workflow: structuredClone(input), preParseFixes: [] };
  }
  if (typeof input !== 'string') {
    throw new Error('Workflow input must be a JSON string or workflow object.');
  }
  let text = input.trim();
  const preParseFixes = [];
  const fenced = text.match(/```(?:json|jsonc)?\s*([\s\S]*?)```/i);
  if (fenced) {
    text = fenced[1].trim();
    preParseFixes.push('Stripped surrounding Markdown code fences (```json ... ```).');
  }
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace > 0 || (lastBrace !== -1 && lastBrace < text.length - 1)) {
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      text = text.slice(firstBrace, lastBrace + 1);
      preParseFixes.push('Trimmed non-JSON prose outside root workflow braces.');
    }
  }
  try {
    return { workflow: JSON.parse(text), preParseFixes };
  } catch {
    const cleaned = stripTrailingCommas(text);
    const parsed = JSON.parse(cleaned);
    preParseFixes.push('Removed invalid trailing commas outside JSON strings.');
    return { workflow: parsed, preParseFixes };
  }
}

function walkStrings(obj, pathStr, cb) {
  if (!obj || typeof obj !== 'object') return;
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) {
      if (typeof obj[i] === 'string') {
        const res = cb(obj[i], `${pathStr}[${i}]`);
        if (res !== undefined) obj[i] = res;
      } else {
        walkStrings(obj[i], `${pathStr}[${i}]`, cb);
      }
    }
    return;
  }
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    const nextPath = `${pathStr}.${key}`;
    if (typeof val === 'string') {
      const res = cb(val, nextPath);
      if (res !== undefined) obj[key] = res;
    } else {
      walkStrings(val, nextPath, cb);
    }
  }
}

function collectEdges(nodes, connections) {
  const incoming = new Set();
  const outgoing = new Set();
  const edges = [];
  if (!connections || typeof connections !== 'object') return { incoming, outgoing, edges };

  const nodeNames = new Set(nodes.map((n) => n.name));
  for (const src of Object.keys(connections)) {
    const slotMap = connections[src];
    if (!slotMap || typeof slotMap !== 'object') continue;
    for (const slotType of Object.keys(slotMap)) {
      const branches = slotMap[slotType];
      if (!Array.isArray(branches)) continue;
      branches.forEach((branch, branchIdx) => {
        if (!Array.isArray(branch)) return;
        branch.forEach((edge) => {
          if (edge && typeof edge.node === 'string') {
            edges.push({
              from: src,
              to: edge.node,
              slotType,
              branchIdx,
              valid: nodeNames.has(src) && nodeNames.has(edge.node)
            });
            outgoing.add(src);
            incoming.add(edge.node);
          }
        });
      });
    }
  }
  return { incoming, outgoing, edges };
}

function computeTopologicalPositions(nodes, connections) {
  const inDegree = new Map();
  const adj = new Map();
  for (const n of nodes) {
    inDegree.set(n.name, 0);
    adj.set(n.name, []);
  }
  for (const src of Object.keys(connections || {})) {
    const slotMap = connections[src];
    if (!slotMap || typeof slotMap !== 'object') continue;
    for (const slotType of Object.keys(slotMap)) {
      for (const branch of slotMap[slotType] || []) {
        if (!Array.isArray(branch)) continue;
        for (const edge of branch) {
          if (edge && adj.has(src) && inDegree.has(edge.node)) {
            adj.get(src).push(edge.node);
            inDegree.set(edge.node, inDegree.get(edge.node) + 1);
          }
        }
      }
    }
  }

  const depth = new Map();
  const queue = [];
  for (const n of nodes) {
    if (inDegree.get(n.name) === 0) {
      depth.set(n.name, 0);
      queue.push(n.name);
    }
  }
  while (queue.length > 0) {
    const cur = queue.shift();
    const d = depth.get(cur) || 0;
    for (const nxt of adj.get(cur) || []) {
      const cand = d + 1;
      if (!depth.has(nxt) || cand > depth.get(nxt)) {
        depth.set(nxt, cand);
      }
      inDegree.set(nxt, inDegree.get(nxt) - 1);
      if (inDegree.get(nxt) <= 0) {
        queue.push(nxt);
      }
    }
  }

  const laneCounts = new Map();
  const coords = new Map();
  for (const n of nodes) {
    if (n.type === 'n8n-nodes-base.stickyNote') {
      coords.set(n.name, [180, 40]);
      continue;
    }
    const d = depth.has(n.name) ? depth.get(n.name) : 0;
    const lane = laneCounts.get(d) || 0;
    laneCounts.set(d, lane + 1);
    coords.set(n.name, [240 + d * 280, 260 + lane * 180]);
  }
  return coords;
}

export function repairWorkflow(input, options = {}) {
  const addRetries = options.addRetries !== false;
  const issues = [];
  const fixesApplied = [];

  let workflow;
  let preParseFixes = [];
  try {
    const parsed = parseWorkflowInput(input);
    workflow = parsed.workflow;
    preParseFixes = parsed.preParseFixes;
    for (const msg of preParseFixes) {
      issues.push({ severity: 'error', code: 'malformed-json-wrapper', node: 'root', message: msg });
      fixesApplied.push(msg);
    }
  } catch (err) {
    return {
      ok: false,
      healthScore: 0,
      issues: [{ severity: 'critical', code: 'json-parse-failed', node: 'root', message: err.message }],
      stats: { totalNodes: 0, edgeCount: 0, critical: 1, error: 0, warning: 0 },
      repaired: null,
      fixesApplied,
      graph: { nodes: [], edges: [] }
    };
  }

  if (!workflow || typeof workflow !== 'object' || Array.isArray(workflow)) {
    return {
      ok: false,
      healthScore: 0,
      issues: [{ severity: 'critical', code: 'invalid-root', node: 'root', message: 'Workflow root must be a JSON object.' }],
      stats: { totalNodes: 0, edgeCount: 0, critical: 1, error: 0, warning: 0 },
      repaired: null,
      fixesApplied,
      graph: { nodes: [], edges: [] }
    };
  }

  if (!workflow.name || typeof workflow.name !== 'string') {
    issues.push({ severity: 'warning', code: 'missing-workflow-name', node: 'root', message: 'Workflow is missing a "name" field.' });
    workflow.name = 'Repaired n8n Workflow';
    fixesApplied.push('Added default workflow name "Repaired n8n Workflow".');
  }

  if (!Array.isArray(workflow.nodes)) {
    issues.push({ severity: 'critical', code: 'missing-nodes-array', node: 'root', message: 'Workflow "nodes" must be an array.' });
    workflow.nodes = [];
    fixesApplied.push('Initialized missing "nodes" array.');
  }

  if (!workflow.connections || typeof workflow.connections !== 'object' || Array.isArray(workflow.connections)) {
    issues.push({ severity: 'error', code: 'missing-connections-map', node: 'root', message: 'Workflow is missing a valid "connections" object.' });
    workflow.connections = {};
    fixesApplied.push('Initialized missing "connections" object.');
  }

  if (!workflow.settings || typeof workflow.settings !== 'object') {
    issues.push({ severity: 'warning', code: 'missing-settings', node: 'root', message: 'Missing settings.executionOrder = "v1".' });
    workflow.settings = { executionOrder: 'v1' };
    fixesApplied.push('Set settings.executionOrder = "v1".');
  } else if (!workflow.settings.executionOrder) {
    issues.push({ severity: 'warning', code: 'missing-execution-order', node: 'root', message: 'Missing settings.executionOrder = "v1".' });
    workflow.settings.executionOrder = 'v1';
    fixesApplied.push('Set settings.executionOrder = "v1".');
  }

  const seenNames = new Map();
  const renamedMap = new Map();
  const lowerNameToCanonical = new Map();

  for (let idx = 0; idx < workflow.nodes.length; idx++) {
    const node = workflow.nodes[idx];
    if (!node || typeof node !== 'object') {
      issues.push({ severity: 'critical', code: 'invalid-node-entry', node: `index:${idx}`, message: 'Node entry is not an object.' });
      continue;
    }

    if (!node.name || typeof node.name !== 'string' || !node.name.trim()) {
      const genName = `Node ${idx + 1}`;
      issues.push({ severity: 'error', code: 'missing-node-name', node: genName, message: `Node #${idx + 1} has no name.` });
      node.name = genName;
      fixesApplied.push(`Assigned name "${genName}" to unnamed node #${idx + 1}.`);
    }

    const originalName = node.name;
    const count = (seenNames.get(originalName) || 0) + 1;
    seenNames.set(originalName, count);
    if (count > 1) {
      const deduped = `${originalName} ${count}`;
      issues.push({ severity: 'error', code: 'duplicate-node-name', node: originalName, message: `Duplicate node name "${originalName}" breaks n8n connection routing.` });
      node.name = deduped;
      renamedMap.set(originalName, deduped);
      fixesApplied.push(`Renamed duplicate node "${originalName}" -> "${deduped}".`);
    }
    lowerNameToCanonical.set(node.name.toLowerCase(), node.name);

    if (!node.id || typeof node.id !== 'string') {
      issues.push({ severity: 'error', code: 'missing-node-id', node: node.name, message: `Node "${node.name}" is missing a UUID "id".` });
      node.id = makeUuid();
      fixesApplied.push(`Generated UUID for "${node.name}".`);
    }

    if (!node.type || typeof node.type !== 'string') {
      issues.push({ severity: 'critical', code: 'missing-node-type', node: node.name, message: `Node "${node.name}" is missing "type".` });
    } else if (HALLUCINATED_ALIASES[node.type]) {
      const alias = HALLUCINATED_ALIASES[node.type];
      const oldType = node.type;
      issues.push({ severity: 'error', code: 'hallucinated-node-type', node: node.name, message: `${oldType}: ${alias.reason}` });
      node.type = alias.replacement;
      if ((oldType === 'n8n-nodes-base.function' || oldType === 'n8n-nodes-base.functionItem') && node.parameters) {
        if (typeof node.parameters.functionCode === 'string' && !node.parameters.jsCode) {
          node.parameters.jsCode = node.parameters.functionCode;
          delete node.parameters.functionCode;
        }
        if (oldType === 'n8n-nodes-base.functionItem' && !node.parameters.mode) {
          node.parameters.mode = 'runOnceForEachItem';
        }
      }
      const meta = OFFICIAL_NODES[node.type];
      if (meta) {
        node.typeVersion = meta.defaultVersion;
      }
      fixesApplied.push(`Replaced hallucinated type "${oldType}" -> "${node.type}" (v${node.typeVersion}) on "${node.name}".`);
    } else if (!OFFICIAL_NODES[node.type]) {
      issues.push({ severity: 'warning', code: 'unverified-node-type', node: node.name, message: `Node type "${node.type}" is outside the verified built-in registry (verify community package is installed).` });
    }

    const officialMeta = OFFICIAL_NODES[node.type];
    if (officialMeta) {
      const tv = node.typeVersion;
      if (typeof tv !== 'number' || Number.isNaN(tv) || !officialMeta.validVersions.includes(tv)) {
        issues.push({
          severity: 'error',
          code: 'invalid-type-version',
          node: node.name,
          message: `Node "${node.name}" (${node.type}) has missing/unsupported typeVersion ${JSON.stringify(tv)}; expected e.g. ${officialMeta.defaultVersion}.`
        });
        node.typeVersion = officialMeta.defaultVersion;
        fixesApplied.push(`Updated typeVersion on "${node.name}" -> ${officialMeta.defaultVersion}.`);
      }

      if (officialMeta.requiresWebhookId && !node.webhookId) {
        issues.push({ severity: 'error', code: 'missing-webhook-id', node: node.name, message: `Webhook/trigger node "${node.name}" is missing a "webhookId" UUID required for production registration.` });
        node.webhookId = makeUuid();
        fixesApplied.push(`Generated webhookId for "${node.name}".`);
      }

      if (node.type === 'n8n-nodes-base.webhook') {
        node.parameters = node.parameters || {};
        if (!node.parameters.path) {
          issues.push({ severity: 'error', code: 'missing-webhook-path', node: node.name, message: `Webhook "${node.name}" is missing parameters.path.` });
          node.parameters.path = node.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'hook';
          fixesApplied.push(`Set webhook path "${node.parameters.path}" on "${node.name}".`);
        }
      }

      if (officialMeta.recommendRetry && node.retryOnFail !== true) {
        issues.push({ severity: 'warning', code: 'missing-http-retry', node: node.name, message: `HTTP node "${node.name}" has no retry policy (retryOnFail=true recommended for API resilience).` });
        if (addRetries) {
          node.retryOnFail = true;
          node.maxTries = 3;
          node.waitBetweenTries = 1500;
          fixesApplied.push(`Added retryOnFail (3 tries, 1500ms) to "${node.name}".`);
        }
      }
    }

    if (!node.parameters || typeof node.parameters !== 'object') {
      node.parameters = {};
    }

    walkStrings(node.parameters, 'parameters', (str, keyPath) => {
      let updated = str;
      for (const pat of SECRET_PATTERNS) {
        pat.regex.lastIndex = 0;
        if (pat.regex.test(updated)) {
          issues.push({
            severity: 'critical',
            code: 'hardcoded-secret',
            node: node.name,
            message: `${pat.label} leaked inline at ${keyPath}. Move to n8n Credentials or $env.${pat.envVar}.`
          });
          pat.regex.lastIndex = 0;
          updated = updated.replace(pat.regex, `={{ $env.${pat.envVar} }}`);
          fixesApplied.push(`Redacted ${pat.label} in "${node.name}" (${keyPath}) -> $env.${pat.envVar}.`);
        }
      }
      if (/\{\{[\s\S]*?\}\}/.test(updated) && !updated.trimStart().startsWith('=') && !keyPath.endsWith('.jsCode') && !keyPath.endsWith('.content')) {
        issues.push({
          severity: 'error',
          code: 'unprefixed-expression',
          node: node.name,
          message: `Expression missing leading "=" at ${keyPath} (n8n will send literal "{{ ... }}" text).`
        });
        updated = `=${updated}`;
        fixesApplied.push(`Prefixed dynamic expression with "=" on "${node.name}" (${keyPath}).`);
      }
      return updated !== str ? updated : undefined;
    });
  }

  // Repair / validate connections
  const nodeNameSet = new Set(workflow.nodes.map((n) => n.name));
  const repairedConnections = {};
  for (const rawSrc of Object.keys(workflow.connections)) {
    const srcName = lowerNameToCanonical.get(rawSrc.toLowerCase()) || rawSrc;
    if (!nodeNameSet.has(srcName)) {
      issues.push({ severity: 'error', code: 'dangling-connection-source', node: rawSrc, message: `Connection references missing source node "${rawSrc}".` });
      fixesApplied.push(`Removed dangling connection from missing node "${rawSrc}".`);
      continue;
    }
    const slotMap = workflow.connections[rawSrc];
    if (!slotMap || typeof slotMap !== 'object') continue;
    const cleanSlots = {};
    for (const slotType of Object.keys(slotMap)) {
      const branches = slotMap[slotType];
      if (!Array.isArray(branches)) continue;
      const cleanBranches = branches.map((branch) => {
        if (!Array.isArray(branch)) return [];
        const validEdges = [];
        for (const edge of branch) {
          if (!edge || typeof edge.node !== 'string') continue;
          const targetName = lowerNameToCanonical.get(edge.node.toLowerCase());
          if (!targetName) {
            issues.push({
              severity: 'error',
              code: 'dangling-connection-target',
              node: srcName,
              message: `Connection from "${srcName}" points to nonexistent target node "${edge.node}".`
            });
            fixesApplied.push(`Pruned broken edge "${srcName}" -> "${edge.node}".`);
            continue;
          }
          if (targetName !== edge.node) {
            issues.push({ severity: 'error', code: 'case-mismatch-connection', node: srcName, message: `Case mismatch on target "${edge.node}" vs "${targetName}".` });
            fixesApplied.push(`Fixed case mismatch in edge "${srcName}" -> "${targetName}".`);
          }
          validEdges.push({
            node: targetName,
            type: edge.type || slotType || 'main',
            index: Number.isInteger(edge.index) ? edge.index : 0
          });
        }
        return validEdges;
      });
      if (cleanBranches.some((b) => b.length > 0)) {
        cleanSlots[slotType] = cleanBranches;
      }
    }
    if (Object.keys(cleanSlots).length > 0) {
      repairedConnections[srcName] = cleanSlots;
    }
  }
  workflow.connections = repairedConnections;

  // Position repair + overlap check
  const topoCoords = computeTopologicalPositions(workflow.nodes, workflow.connections);
  const seenPos = new Set();
  for (const node of workflow.nodes) {
    const posOk =
      Array.isArray(node.position) &&
      node.position.length === 2 &&
      typeof node.position[0] === 'number' &&
      typeof node.position[1] === 'number' &&
      Number.isFinite(node.position[0]) &&
      Number.isFinite(node.position[1]);
    const posKey = posOk ? `${node.position[0]}:${node.position[1]}` : '';
    if (!posOk || seenPos.has(posKey)) {
      issues.push({
        severity: 'warning',
        code: posOk ? 'overlapping-position' : 'missing-position',
        node: node.name,
        message: posOk ? `Node "${node.name}" overlaps another node at [${node.position.join(', ')}].` : `Node "${node.name}" is missing canvas position.`
      });
      const newPos = topoCoords.get(node.name) || [240, 260];
      node.position = newPos;
      seenPos.add(`${newPos[0]}:${newPos[1]}`);
      fixesApplied.push(`Auto-laid out "${node.name}" at [${newPos.join(', ')}].`);
    } else {
      seenPos.add(posKey);
    }
  }

  // Graph & orphan audit
  const { incoming, outgoing, edges } = collectEdges(workflow.nodes, workflow.connections);
  const nonSticky = workflow.nodes.filter((n) => n.type !== 'n8n-nodes-base.stickyNote');
  if (nonSticky.length > 1) {
    for (const node of nonSticky) {
      const isTrigger = node.type === 'n8n-nodes-base.errorTrigger' || /trigger/i.test(node.type || '') || node.type === 'n8n-nodes-base.webhook';
      if (!incoming.has(node.name) && !outgoing.has(node.name) && !isTrigger) {
        issues.push({
          severity: 'warning',
          code: 'orphan-node',
          node: node.name,
          message: `Node "${node.name}" has zero incoming or outgoing connections.`
        });
      }
    }
  }

  const critical = issues.filter((i) => i.severity === 'critical').length;
  const error = issues.filter((i) => i.severity === 'error').length;
  const warning = issues.filter((i) => i.severity === 'warning').length;
  const healthScore = Math.max(0, 100 - critical * 25 - error * 15 - warning * 5);

  const graphNodes = workflow.nodes
    .filter((n) => n.type !== 'n8n-nodes-base.stickyNote')
    .map((n) => ({
      id: n.id,
      name: n.name,
      type: n.type,
      typeVersion: n.typeVersion,
      position: n.position,
      category: OFFICIAL_NODES[n.type]?.category || 'other'
    }));

  return {
    ok: critical === 0 && error === 0,
    healthScore,
    issues,
    stats: {
      totalNodes: workflow.nodes.length,
      executableNodes: graphNodes.length,
      edgeCount: edges.length,
      critical,
      error,
      warning
    },
    repaired: workflow,
    fixesApplied,
    graph: {
      nodes: graphNodes,
      edges
    }
  };
}

export function auditWorkflow(input, options = {}) {
  const res = repairWorkflow(input, options);
  return {
    ok: res.ok,
    healthScore: res.healthScore,
    issues: res.issues,
    stats: res.stats,
    graph: res.graph
  };
}
