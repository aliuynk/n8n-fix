/**
 * Official n8n node registry & common LLM-hallucinated / deprecated node mappings.
 * Safe for both Node.js (ESM) and browser environments.
 */

export const OFFICIAL_NODES = {
  'n8n-nodes-base.manualTrigger': { label: 'Manual Trigger', category: 'trigger', defaultVersion: 1, validVersions: [1] },
  'n8n-nodes-base.scheduleTrigger': { label: 'Schedule Trigger', category: 'trigger', defaultVersion: 1.2, validVersions: [1, 1.1, 1.2] },
  'n8n-nodes-base.webhook': { label: 'Webhook', category: 'trigger', defaultVersion: 2, validVersions: [1, 1.1, 2], requiresWebhookId: true },
  'n8n-nodes-base.errorTrigger': { label: 'Error Trigger', category: 'trigger', defaultVersion: 1, validVersions: [1] },
  'n8n-nodes-base.stripeTrigger': { label: 'Stripe Trigger', category: 'trigger', defaultVersion: 1, validVersions: [1], requiresWebhookId: true },
  'n8n-nodes-base.shopifyTrigger': { label: 'Shopify Trigger', category: 'trigger', defaultVersion: 1, validVersions: [1], requiresWebhookId: true },
  'n8n-nodes-base.telegramTrigger': { label: 'Telegram Trigger', category: 'trigger', defaultVersion: 1.1, validVersions: [1, 1.1], requiresWebhookId: true },
  'n8n-nodes-base.gmailTrigger': { label: 'Gmail Trigger', category: 'trigger', defaultVersion: 1.2, validVersions: [1, 1.1, 1.2] },
  'n8n-nodes-base.httpRequest': { label: 'HTTP Request', category: 'core', defaultVersion: 4.2, validVersions: [3, 4, 4.1, 4.2], recommendRetry: true },
  'n8n-nodes-base.code': { label: 'Code', category: 'core', defaultVersion: 2, validVersions: [1, 2] },
  'n8n-nodes-base.if': { label: 'IF', category: 'logic', defaultVersion: 2.2, validVersions: [1, 2, 2.1, 2.2] },
  'n8n-nodes-base.switch': { label: 'Switch', category: 'logic', defaultVersion: 3.2, validVersions: [1, 2, 3, 3.1, 3.2] },
  'n8n-nodes-base.set': { label: 'Edit Fields (Set)', category: 'core', defaultVersion: 3.4, validVersions: [1, 2, 3, 3.3, 3.4] },
  'n8n-nodes-base.merge': { label: 'Merge', category: 'logic', defaultVersion: 3, validVersions: [2, 2.1, 3] },
  'n8n-nodes-base.splitInBatches': { label: 'Loop Over Items', category: 'logic', defaultVersion: 3, validVersions: [1, 2, 3] },
  'n8n-nodes-base.aggregate': { label: 'Aggregate', category: 'core', defaultVersion: 1, validVersions: [1] },
  'n8n-nodes-base.wait': { label: 'Wait', category: 'logic', defaultVersion: 1.1, validVersions: [1, 1.1] },
  'n8n-nodes-base.respondToWebhook': { label: 'Respond to Webhook', category: 'core', defaultVersion: 1.1, validVersions: [1, 1.1] },
  'n8n-nodes-base.stickyNote': { label: 'Sticky Note', category: 'meta', defaultVersion: 1, validVersions: [1] },
  'n8n-nodes-base.slack': { label: 'Slack', category: 'app', defaultVersion: 2.2, validVersions: [1, 2, 2.1, 2.2] },
  'n8n-nodes-base.gmail': { label: 'Gmail', category: 'app', defaultVersion: 2.1, validVersions: [1, 2, 2.1] },
  'n8n-nodes-base.googleSheets': { label: 'Google Sheets', category: 'app', defaultVersion: 4.5, validVersions: [3, 4, 4.4, 4.5] },
  'n8n-nodes-base.postgres': { label: 'Postgres', category: 'data', defaultVersion: 2.5, validVersions: [1, 2, 2.4, 2.5] },
  'n8n-nodes-base.notion': { label: 'Notion', category: 'app', defaultVersion: 2.2, validVersions: [1, 2, 2.1, 2.2] },
  'n8n-nodes-base.airtable': { label: 'Airtable', category: 'app', defaultVersion: 2.1, validVersions: [1, 2, 2.1] },
  'n8n-nodes-base.telegram': { label: 'Telegram', category: 'app', defaultVersion: 1.2, validVersions: [1, 1.1, 1.2] },
  'n8n-nodes-base.hubspot': { label: 'HubSpot', category: 'app', defaultVersion: 2.1, validVersions: [1, 2, 2.1] },
  'n8n-nodes-base.shopify': { label: 'Shopify', category: 'app', defaultVersion: 1, validVersions: [1] },
  'n8n-nodes-base.stripe': { label: 'Stripe', category: 'app', defaultVersion: 1, validVersions: [1] },
  'n8n-nodes-base.discord': { label: 'Discord', category: 'app', defaultVersion: 2, validVersions: [1, 2] },
  'n8n-nodes-base.extractFromFile': { label: 'Extract from File', category: 'core', defaultVersion: 1, validVersions: [1] },
  '@n8n/n8n-nodes-langchain.openAi': { label: 'OpenAI', category: 'ai', defaultVersion: 1.8, validVersions: [1, 1.4, 1.6, 1.8] },
  '@n8n/n8n-nodes-langchain.agent': { label: 'AI Agent', category: 'ai', defaultVersion: 1.7, validVersions: [1, 1.6, 1.7] },
  '@n8n/n8n-nodes-langchain.chainLlm': { label: 'Basic LLM Chain', category: 'ai', defaultVersion: 1.5, validVersions: [1, 1.4, 1.5] },
  '@n8n/n8n-nodes-langchain.lmChatOpenAi': { label: 'OpenAI Chat Model', category: 'ai-subnode', defaultVersion: 1.2, validVersions: [1, 1.1, 1.2] },
  '@n8n/n8n-nodes-langchain.lmChatAnthropic': { label: 'Anthropic Chat Model', category: 'ai-subnode', defaultVersion: 1.3, validVersions: [1, 1.2, 1.3] },
  '@n8n/n8n-nodes-langchain.lmChatGoogleGemini': { label: 'Google Gemini Chat Model', category: 'ai-subnode', defaultVersion: 1, validVersions: [1] },
  '@n8n/n8n-nodes-langchain.memoryBufferWindow': { label: 'Simple Memory', category: 'ai-subnode', defaultVersion: 1.3, validVersions: [1, 1.2, 1.3] },
  '@n8n/n8n-nodes-langchain.toolHttpRequest': { label: 'HTTP Request Tool', category: 'ai-subnode', defaultVersion: 1.1, validVersions: [1, 1.1] }
};

export const HALLUCINATED_ALIASES = {
  'n8n-nodes-base.openAi': {
    replacement: '@n8n/n8n-nodes-langchain.openAi',
    reason: 'Legacy or LLM-hallucinated OpenAI package path; modern n8n uses @n8n/n8n-nodes-langchain.openAi'
  },
  'n8n-nodes-base.openai': {
    replacement: '@n8n/n8n-nodes-langchain.openAi',
    reason: 'Invalid lowercase node type; modern n8n uses @n8n/n8n-nodes-langchain.openAi'
  },
  'n8n-nodes-base.chatGpt': {
    replacement: '@n8n/n8n-nodes-langchain.openAi',
    reason: 'LLM-hallucinated node name "chatGpt" does not exist in n8n'
  },
  'n8n-nodes-base.chatgpt': {
    replacement: '@n8n/n8n-nodes-langchain.openAi',
    reason: 'LLM-hallucinated node name "chatgpt" does not exist in n8n'
  },
  'n8n-nodes-base.claude': {
    replacement: '@n8n/n8n-nodes-langchain.lmChatAnthropic',
    reason: 'Hallucinated node type "claude"; use @n8n/n8n-nodes-langchain.lmChatAnthropic'
  },
  'n8n-nodes-base.anthropic': {
    replacement: '@n8n/n8n-nodes-langchain.lmChatAnthropic',
    reason: 'Hallucinated node type "anthropic"; use @n8n/n8n-nodes-langchain.lmChatAnthropic'
  },
  'n8n-nodes-base.gemini': {
    replacement: '@n8n/n8n-nodes-langchain.lmChatGoogleGemini',
    reason: 'Hallucinated node type "gemini"; use @n8n/n8n-nodes-langchain.lmChatGoogleGemini'
  },
  'n8n-nodes-base.aiAgent': {
    replacement: '@n8n/n8n-nodes-langchain.agent',
    reason: 'LLM-hallucinated package prefix; AI Agent lives under @n8n/n8n-nodes-langchain.agent'
  },
  'n8n-nodes-base.llmChain': {
    replacement: '@n8n/n8n-nodes-langchain.chainLlm',
    reason: 'Hallucinated node type; Basic LLM Chain uses @n8n/n8n-nodes-langchain.chainLlm'
  },
  'n8n-nodes-base.http': {
    replacement: 'n8n-nodes-base.httpRequest',
    reason: 'Truncated LLM-hallucinated type; official type is n8n-nodes-base.httpRequest'
  },
  'n8n-nodes-base.httpRequests': {
    replacement: 'n8n-nodes-base.httpRequest',
    reason: 'Plural typo hallucinated by LLMs; official type is n8n-nodes-base.httpRequest'
  },
  'n8n-nodes-base.function': {
    replacement: 'n8n-nodes-base.code',
    reason: 'Deprecated Function node removed in modern n8n; migrate functionCode to n8n-nodes-base.code (jsCode)'
  },
  'n8n-nodes-base.functionItem': {
    replacement: 'n8n-nodes-base.code',
    reason: 'Deprecated Function Item node; migrate to n8n-nodes-base.code (runOnceForEachItem)'
  },
  'n8n-nodes-base.cron': {
    replacement: 'n8n-nodes-base.scheduleTrigger',
    reason: 'Deprecated Cron node; modern workflows use n8n-nodes-base.scheduleTrigger'
  },
  'n8n-nodes-base.ifElse': {
    replacement: 'n8n-nodes-base.if',
    reason: 'Hallucinated node name "ifElse"; official node is n8n-nodes-base.if'
  },
  'n8n-nodes-base.slackPost': {
    replacement: 'n8n-nodes-base.slack',
    reason: 'Hallucinated action-suffixed node type; official type is n8n-nodes-base.slack'
  },
  'n8n-nodes-base.gmailSend': {
    replacement: 'n8n-nodes-base.gmail',
    reason: 'Hallucinated action-suffixed node type; official type is n8n-nodes-base.gmail'
  },
  'n8n-nodes-base.googleSheet': {
    replacement: 'n8n-nodes-base.googleSheets',
    reason: 'Singular typo; official node is n8n-nodes-base.googleSheets'
  },
  'n8n-nodes-base.postgresql': {
    replacement: 'n8n-nodes-base.postgres',
    reason: 'Hallucinated full name "postgresql"; official node is n8n-nodes-base.postgres'
  },
  'n8n-nodes-base.webhookTrigger': {
    replacement: 'n8n-nodes-base.webhook',
    reason: 'Hallucinated suffix; official node is n8n-nodes-base.webhook'
  },
  'n8n-nodes-base.delay': {
    replacement: 'n8n-nodes-base.wait',
    reason: 'Hallucinated node name "delay"; official node is n8n-nodes-base.wait'
  }
};

export const SECRET_PATTERNS = [
  { regex: /\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{18,}\b/g, envVar: 'OPENAI_API_KEY', label: 'OpenAI / Stripe Secret Key' },
  { regex: /\b(?:ghp|gho|ghu|ghs)_[A-Za-z0-9]{20,}\b/g, envVar: 'GITHUB_TOKEN', label: 'GitHub Token' },
  { regex: /\bgithub_pat_[A-Za-z0-9_]{24,}\b/g, envVar: 'GITHUB_TOKEN', label: 'GitHub Fine-Grained Token' },
  { regex: /\bxox[baprs]-[A-Za-z0-9-]{12,}\b/g, envVar: 'SLACK_BOT_TOKEN', label: 'Slack Bot/User Token' },
  { regex: /\bAIza[0-9A-Za-z_-]{20,}\b/g, envVar: 'GOOGLE_API_KEY', label: 'Google API Key' },
  { regex: /\bsk_live_[A-Za-z0-9]{18,}\b/g, envVar: 'STRIPE_SECRET_KEY', label: 'Stripe Live Secret Key' },
  { regex: /\bBearer\s+[A-Za-z0-9._-]{24,}\b/g, envVar: 'API_BEARER_TOKEN', label: 'Hardcoded Bearer Token' }
];
