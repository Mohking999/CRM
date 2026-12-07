import type { CrmState, FlowMessage } from '../types/crm';
import { computeWorkspaceIntelligence } from './crmIntelligence';

export type AiProviderId =
  | 'openai'
  | 'gemini'
  | 'anthropic'
  | 'openrouter'
  | 'groq'
  | 'custom';

export interface AiChatConfig {
  provider: AiProviderId;
  endpointUrl: string;
  model: string;
  apiKey: string;
}

export const AI_CHAT_STORAGE_KEY = 'crm_ai_chat_config_v1';

export const AI_PROVIDER_PRESETS: Record<
  AiProviderId,
  { label: string; defaultUrl: string; defaultModel: string; keyPlaceholder: string }
> = {
  openai: {
    label: 'OpenAI',
    defaultUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4.1-mini',
    keyPlaceholder: 'sk-...',
  },
  gemini: {
    label: 'Google Gemini',
    defaultUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.5-flash',
    keyPlaceholder: 'AIza...',
  },
  anthropic: {
    label: 'Anthropic Claude',
    defaultUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-sonnet-4-20250514',
    keyPlaceholder: 'sk-ant-...',
  },
  openrouter: {
    label: 'OpenRouter (Any Model)',
    defaultUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    keyPlaceholder: 'sk-or-...',
  },
  groq: {
    label: 'Groq',
    defaultUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    keyPlaceholder: 'gsk_...',
  },
  custom: {
    label: 'Custom OpenAI-Compatible',
    defaultUrl: 'http://localhost:11434/v1',
    defaultModel: 'llama3.2',
    keyPlaceholder: 'Optional API key...',
  },
};

export const DEFAULT_AI_CHAT_CONFIG: AiChatConfig = {
  provider: 'openai',
  endpointUrl: AI_PROVIDER_PRESETS.openai.defaultUrl,
  model: AI_PROVIDER_PRESETS.openai.defaultModel,
  apiKey: '',
};

export function loadAiChatConfig(): AiChatConfig {
  try {
    const raw = localStorage.getItem(AI_CHAT_STORAGE_KEY);
    if (!raw) return DEFAULT_AI_CHAT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AiChatConfig>;
    const provider: AiProviderId =
      parsed.provider && parsed.provider in AI_PROVIDER_PRESETS ? parsed.provider : 'openai';
    const preset = AI_PROVIDER_PRESETS[provider];
    return {
      provider,
      endpointUrl: (parsed.endpointUrl ?? preset.defaultUrl).trim() || preset.defaultUrl,
      model: (parsed.model ?? preset.defaultModel).trim() || preset.defaultModel,
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
    };
  } catch {
    return DEFAULT_AI_CHAT_CONFIG;
  }
}

export function saveAiChatConfig(config: AiChatConfig): void {
  try {
    localStorage.setItem(AI_CHAT_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

export function clearAiChatConfig(): AiChatConfig {
  try {
    localStorage.removeItem(AI_CHAT_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  return DEFAULT_AI_CHAT_CONFIG;
}

export function isAiConfigReady(config: AiChatConfig): boolean {
  if (config.provider === 'custom') {
    return Boolean(config.endpointUrl.trim() && config.model.trim());
  }
  return Boolean(config.apiKey.trim() && config.model.trim());
}

function buildSystemPrompt(state: CrmState): string {
  const openTasks = state.tasks.filter((t) => t.status !== 'Done').length;
  const pipelineTotal = state.deals.reduce((sum, d) => sum + d.amount, 0);
  const intel = computeWorkspaceIntelligence(state);
  const topOpps = intel.topOpportunities
    .slice(0, 3)
    .map((o) => `${o.title} (${o.tier} ${o.score})`)
    .join(', ');
  const topWilayas = intel.wilayaDemand
    .slice(0, 4)
    .map((w) => `${w.label}:${w.count}`)
    .join(', ');
  return [
    `You are the AI Assistant for ${state.settings.brandName} CRM.`,
    `Workspace snapshot: ${state.leads.length} leads, ${state.deals.length} deals (total ${pipelineTotal} ${state.settings.currency}), ${state.contacts.length} contacts, ${state.organizations.length} organizations, ${openTasks} open tasks, ${state.callLogs.length} call logs.`,
    topOpps ? `Top opportunities: ${topOpps}.` : '',
    `Follow-up risks: ${intel.atRiskItems.length} item(s).`,
    topWilayas ? `Wilaya demand: ${topWilayas}.` : '',
    `Be concise, accurate, and ground recommendations in the workspace metrics above.`,
  ]
    .filter(Boolean)
    .join(' ');
}

export async function sendAiChatRequest(
  config: AiChatConfig,
  history: FlowMessage[],
  userPrompt: string,
  state: CrmState
): Promise<string> {
  const baseUrl = config.endpointUrl.trim().replace(/\/+$/, '');
  const model = config.model.trim();
  const apiKey = config.apiKey.trim();
  const systemPrompt = buildSystemPrompt(state);
  const recentHistory = history.slice(-10).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  if (config.provider === 'gemini') {
    const endpoint = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const contents = [
      ...recentHistory.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      })),
      { role: 'user', parts: [{ text: userPrompt }] },
    ];
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
      }),
    });
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      error?: { message?: string };
    };
    if (!res.ok) {
      throw new Error(data.error?.message || `Gemini request failed (${res.status})`);
    }
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) throw new Error('Gemini returned an empty response.');
    return text;
  }

  if (config.provider === 'anthropic') {
    const res = await fetch(`${baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        max_tokens: 1024,
        system: systemPrompt,
        messages: [...recentHistory, { role: 'user', content: userPrompt }],
      }),
    });
    const data = (await res.json()) as {
      content?: Array<{ type?: string; text?: string }>;
      error?: { message?: string };
    };
    if (!res.ok) {
      throw new Error(data.error?.message || `Anthropic request failed (${res.status})`);
    }
    const text = data.content?.find((c) => c.type === 'text')?.text?.trim();
    if (!text) throw new Error('Anthropic returned an empty response.');
    return text;
  }

  // OpenAI, OpenRouter, Groq, or Custom OpenAI-compatible
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        ...recentHistory,
        { role: 'user', content: userPrompt },
      ],
    }),
  });
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string };
  };
  if (!res.ok) {
    throw new Error(data.error?.message || `AI provider request failed (${res.status})`);
  }
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('AI provider returned an empty response.');
  return text;
}
