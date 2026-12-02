# n8n-fix & FlowVault

**Deterministic linter, hallucinated-node auto-repair engine, and interactive graph debugger for broken ChatGPT/Claude `n8n` workflow JSONs — plus 30 battle-tested production blueprints.**

- **Live Browser Auto-Repair Studio (Free, 100% Client-Side):** https://aliuynk.github.io/n8n-fix/
- **FlowVault Starter (5 Free Production Workflows + CLI Kit, Pay What You Want `$0+`):** https://github.com/aliuynk/n8n-fix/releases/download/v1.0.0/flowvault-starter-v1.0.0.zip
- **FlowVault Pro (All 30 Production Workflows + CI Linter, `$14` one-time):** https://tomris.gumroad.com/l/flowvault

---

## Why `n8n-fix` Exists

LLMs (ChatGPT, Claude, Gemini) save time scaffolding automations, but raw LLM-exported `n8n` JSON files routinely fail on import or runtime:
1. **Hallucinated or deprecated node types** (`n8n-nodes-base.openAi`, `n8n-nodes-base.chatGpt`, `n8n-nodes-base.claude`, `n8n-nodes-base.httpRequests`, legacy `n8n-nodes-base.function`).
2. **Missing or invalid `typeVersion` / `webhookId` UUIDs** that break production webhook registration.
3. **Unprefixed expressions** (`"Hello {{ $json.name }}"` missing the leading `=`), causing n8n to send literal curly braces.
4. **Dangling / case-mismatched `connections` & duplicate node names** causing silent routing failures.
5. **Hardcoded API keys (`sk-...`, `ghp_...`, `xoxb-...`)** pasted into node parameters.

`n8n-fix` validates and deterministically repairs every one of these errors locally with **zero runtime dependencies**.

---

## CLI Quick Start

```bash
git clone https://github.com/aliuynk/n8n-fix.git
cd n8n-fix

# Audit every workflow JSON (exits 1 in CI if any critical/error issue exists)
node ./bin/n8n-fix.mjs audit ./workflows/free

# Repair a broken ChatGPT/Claude n8n export
node ./bin/n8n-fix.mjs repair ./broken-export.json --out ./repaired.json
```

---

## Included Free Production Blueprints (`workflows/free/`)

| # | Workflow | Trigger | Nodes | Score |
| --- | --- | --- | :---: | :---: |
| `01` | **AI Lead Enrichment & ICP Score Router** | Webhook | 8 | 100/100 |
| `02` | **Stripe Payment -> Tax Receipt, Sheet Ledger & Slack Alert** | Stripe | 8 | 100/100 |
| `03` | **Scheduled Competitor Pricing & Plan Change Watcher** | Schedule | 8 | 100/100 |
| `04` | **Support Ticket AI Triage & Draft Reply (HITL)** | Webhook | 8 | 100/100 |
| `05` | **Daily 08:30 Executive Revenue, Churn & Error KPI Digest** | Schedule | 8 | 100/100 |

Every blueprint includes an `Error Trigger -> Slack` alert branch, `retryOnFail` resilience on HTTP nodes, and clean `$env` credential references.

---

## Upgrade to FlowVault Pro (`$14`)

Unlock all **30 pre-audited (`100/100`) production systems** across E-Commerce, LangChain AI Agents, B2B CRM Signals, Content Repurposing, Finance OCR & DevOps monitoring + `.github/workflows/n8n-lint.yml`:
https://tomris.gumroad.com/l/flowvault

## License

MIT — see [LICENSE](./LICENSE).
