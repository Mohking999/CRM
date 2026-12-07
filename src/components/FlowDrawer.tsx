import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Eye,
  EyeOff,
  History,
  KeyRound,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { figmaAssets } from '../assets/figma';
import type { UserProfile } from '../config/appConfig';
import type { FlowMessage } from '../types/crm';
import {
  AI_PROVIDER_PRESETS,
  isAiConfigReady,
  type AiChatConfig,
  type AiProviderId,
} from '../utils/aiChatClient';

interface FlowDrawerProps {
  open: boolean;
  profile: UserProfile;
  consentStatus: 'pending' | 'accepted' | 'rejected';
  messages: FlowMessage[];
  subAgentLogs: string[];
  aiConfig: AiChatConfig;
  onChangeConsent: (status: 'pending' | 'accepted' | 'rejected') => void;
  onChangeAiConfig: (next: AiChatConfig) => void;
  onClearAiConfig: () => void;
  onSendMessage: (text: string) => void;
  onClearMessages: () => void;
  onClose: () => void;
}

export function FlowDrawer({
  open,
  profile,
  consentStatus,
  messages,
  subAgentLogs,
  aiConfig,
  onChangeConsent,
  onChangeAiConfig,
  onClearAiConfig,
  onSendMessage,
  onClearMessages,
  onClose,
}: FlowDrawerProps) {
  const [showSubAgentPane, setShowSubAgentPane] = useState(false);
  const [showProcessors, setShowProcessors] = useState(false);
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [showKeyText, setShowKeyText] = useState(false);
  const [draftConfig, setDraftConfig] = useState<AiChatConfig>(aiConfig);
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  if (!open) return null;

  const modelConnected = isAiConfigReady(aiConfig);
  const showingProviderPanel = showApiConfig || consentStatus === 'rejected';

  const handleSelectProvider = (provider: AiProviderId) => {
    const preset = AI_PROVIDER_PRESETS[provider];
    setDraftConfig((prev) => ({
      ...prev,
      provider,
      endpointUrl: preset.defaultUrl,
      model: preset.defaultModel,
    }));
  };

  const handleSaveProviderConfig = () => {
    const preset = AI_PROVIDER_PRESETS[draftConfig.provider];
    onChangeAiConfig({
      provider: draftConfig.provider,
      endpointUrl: draftConfig.endpointUrl.trim() || preset.defaultUrl,
      model: draftConfig.model.trim() || preset.defaultModel,
      apiKey: draftConfig.apiKey.trim(),
    });
    setShowApiConfig(false);
    if (consentStatus !== 'accepted') {
      onChangeConsent('accepted');
    }
  };

  const submitDraft = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setDraft('');
  };

  return (
    <aside className="fixed inset-0 z-40 flex h-full w-full shrink-0 border-l border-[#ededed] bg-white md:static md:inset-auto md:w-auto">
      <div className="flex h-full w-full flex-col bg-white md:w-[420px]">
        {/* Top bar */}
        <div className="flex h-[43px] shrink-0 items-center justify-between border-b border-[#e6e6e6] px-[12px]">
          <div className="flex items-center gap-2 pl-1">
            <span className="text-[13px] font-medium text-[#171717]">AI Assistant</span>
            {modelConnected && (
              <span
                title={`${AI_PROVIDER_PRESETS[aiConfig.provider].label} · ${aiConfig.model}`}
                className="max-w-[155px] truncate rounded-full bg-[#eef8f0] px-2 py-0.5 text-[11px] font-medium text-[#166534]"
              >
                {aiConfig.model}
              </span>
            )}
          </div>
          <div className="flex items-center gap-[4px]">
            <button
              type="button"
              onClick={() => {
                setDraftConfig(aiConfig);
                setShowApiConfig((prev) => !prev);
              }}
              title="Configure AI Model & API Key"
              className={`relative flex size-[28px] items-center justify-center rounded-[8px] text-[#171717] transition-colors ${
                showingProviderPanel ? 'bg-[#ededed]' : 'hover:bg-[#f3f3f3]'
              }`}
            >
              <KeyRound className="size-[15px]" strokeWidth={1.75} />
              {modelConnected && (
                <span className="absolute right-1 top-1 size-[6px] rounded-full bg-[#16a34a]" />
              )}
            </button>
            <button
              type="button"
              onClick={onClearMessages}
              title="Clear chat"
              className="flex size-[28px] items-center justify-center rounded-[8px] text-[#171717] transition-colors hover:bg-[#f3f3f3]"
            >
              <Trash2 className="size-[15px]" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={onClearMessages}
              title="New conversation"
              className="flex size-[28px] items-center justify-center rounded-[8px] text-[#171717] transition-colors hover:bg-[#f3f3f3]"
            >
              <Plus className="size-[16px]" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => setShowSubAgentPane((prev) => !prev)}
              title="Toggle execution trace thread"
              className={`flex size-[28px] items-center justify-center rounded-[8px] text-[#171717] transition-colors ${
                showSubAgentPane ? 'bg-[#ededed]' : 'hover:bg-[#f3f3f3]'
              }`}
            >
              {showSubAgentPane ? (
                <PanelRightClose className="size-[16px]" strokeWidth={1.75} />
              ) : (
                <PanelRightOpen className="size-[16px]" strokeWidth={1.75} />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close AI Assistant"
              className="flex size-[28px] items-center justify-center rounded-[8px] text-[#171717] transition-colors hover:bg-[#f3f3f3]"
            >
              <X className="size-[16px]" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* AI Model & API Key Configuration Panel */}
        {showingProviderPanel && (
          <div className="flex flex-1 flex-col justify-center overflow-y-auto px-[24px] py-4">
            <div className="rounded-[12px] border border-[#ededed] bg-[#fafafa] p-4">
              <div className="flex items-center gap-2">
                <img alt="" src={figmaAssets.flow.logo} className="size-5" />
                <h3 className="text-[15px] font-semibold text-[#0f0f0f]">
                  Connect AI Model &amp; API Key
                </h3>
              </div>
              <p className="mt-1.5 text-[13px] text-[#525252]">
                Choose any AI provider or custom OpenAI-compatible endpoint, enter your model ID
                and API key. Saved locally in your browser.
              </p>
              <div className="mt-4 flex flex-col gap-3">
                <label className="flex flex-col gap-1 text-[12px] font-medium text-[#525252]">
                  AI Provider
                  <select
                    value={draftConfig.provider}
                    onChange={(e) => handleSelectProvider(e.target.value as AiProviderId)}
                    className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[13px] text-[#171717] focus:outline-none"
                  >
                    {(Object.keys(AI_PROVIDER_PRESETS) as AiProviderId[]).map((key) => (
                      <option key={key} value={key}>
                        {AI_PROVIDER_PRESETS[key].label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-[12px] font-medium text-[#525252]">
                  Model ID (any model)
                  <input
                    type="text"
                    value={draftConfig.model}
                    onChange={(e) =>
                      setDraftConfig((prev) => ({ ...prev, model: e.target.value }))
                    }
                    placeholder={AI_PROVIDER_PRESETS[draftConfig.provider].defaultModel}
                    className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[13px] text-[#171717] focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1 text-[12px] font-medium text-[#525252]">
                  API Endpoint URL
                  <input
                    type="text"
                    value={draftConfig.endpointUrl}
                    onChange={(e) =>
                      setDraftConfig((prev) => ({ ...prev, endpointUrl: e.target.value }))
                    }
                    placeholder={AI_PROVIDER_PRESETS[draftConfig.provider].defaultUrl}
                    className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[13px] text-[#171717] focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1 text-[12px] font-medium text-[#525252]">
                  API Key
                  <div className="flex items-center gap-1.5">
                    <input
                      type={showKeyText ? 'text' : 'password'}
                      value={draftConfig.apiKey}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({ ...prev, apiKey: e.target.value }))
                      }
                      placeholder={AI_PROVIDER_PRESETS[draftConfig.provider].keyPlaceholder}
                      className="h-[32px] flex-1 rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[13px] text-[#171717] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKeyText((prev) => !prev)}
                      title={showKeyText ? 'Hide API key' : 'Show API key'}
                      className="flex size-[32px] shrink-0 items-center justify-center rounded-[8px] border border-[#e2e2e2] bg-white text-[#525252] hover:bg-[#f3f3f3]"
                    >
                      {showKeyText ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </label>

                <div className="mt-1 flex gap-2">
                  <button
                    type="button"
                    onClick={handleSaveProviderConfig}
                    className="btn-accent h-[30px] flex-1 rounded-[8px] text-[13px] font-medium text-white"
                  >
                    Save &amp; Use Model
                  </button>
                  {modelConnected && (
                    <button
                      type="button"
                      onClick={() => {
                        onClearAiConfig();
                        setShowApiConfig(false);
                      }}
                      className="h-[30px] rounded-[8px] border border-[#e2e2e2] bg-white px-3 text-[13px] text-[#525252] hover:bg-[#f3f3f3]"
                    >
                      Clear Key
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowApiConfig(false);
                      if (consentStatus === 'rejected') {
                        onChangeConsent('pending');
                      }
                    }}
                    className="h-[30px] rounded-[8px] bg-[#f3f3f3] px-3 text-[13px] text-[#171717] hover:bg-[#e7e7e7]"
                  >
                    Back
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Consent prompt */}
        {!showingProviderPanel && consentStatus === 'pending' && (
          <div className="flex flex-1 flex-col items-center px-[20px] pt-[124px] text-center">
            <img alt="AI Assistant" src={figmaAssets.flow.logo} className="size-[28px]" />
            <h2 className="mt-[16px] text-[18px] font-semibold leading-[24.3px] tracking-[0.18px] text-[#0f0f0f]">
              Hello, {profile.shortName}
            </h2>
            <p className="mt-[6px] max-w-[360px] text-[14px] leading-[21px] tracking-[0.28px] text-[#525252]">
              AI Assistant runs CRM queries locally or connects to your own AI model API key. See the{' '}
              <button
                type="button"
                onClick={() => setShowProcessors((prev) => !prev)}
                className="text-[#171717] underline underline-offset-2"
              >
                list of data processors
              </button>
              .
            </p>
            {showProcessors && (
              <div className="mt-3 w-full max-w-[340px] rounded-[8px] border border-[#ededed] bg-[#f8f8f8] p-3 text-left text-[12px] text-[#525252]">
                <p className="font-medium text-[#171717]">Authorized Sub-Processors</p>
                <p className="mt-1">• Local CRM Execution Engine (Zero external telemetry)</p>
                <p>• Optional User-Configured AI Provider (OpenAI, Gemini, Claude, OpenRouter, Groq, or Custom)</p>
              </div>
            )}
            <div className="mt-[24px] flex items-center justify-center gap-[8px]">
              <button
                type="button"
                onClick={() => onChangeConsent('accepted')}
                className="btn-accent flex h-[28px] items-center justify-center rounded-[8px] px-[10px] text-[14px] tracking-[0.28px] text-white"
              >
                I understand, continue
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftConfig(aiConfig);
                  setShowApiConfig(true);
                }}
                className="flex h-[28px] items-center justify-center rounded-[8px] bg-[#f3f3f3] px-[10px] text-[14px] tracking-[0.28px] text-[#171717] transition-colors hover:bg-[#e6e6e6]"
              >
                Add API Key
              </button>
            </div>
          </div>
        )}

        {/* Chat stream */}
        {!showingProviderPanel && consentStatus === 'accepted' && (
          <>
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-[20px] py-[16px]">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <img alt="AI Assistant" src={figmaAssets.flow.logo} className="size-[28px]" />
                  <h3 className="mt-3 text-[16px] font-semibold text-[#0f0f0f]">
                    Ask AI Assistant anything or run CRM actions
                  </h3>
                  <p className="mt-1 max-w-[320px] text-[13px] text-[#525252]">
                    {modelConnected
                      ? `Connected to ${AI_PROVIDER_PRESETS[aiConfig.provider].label} (${aiConfig.model}).`
                      : 'Running locally. Click the key icon above to connect any AI model API key.'}
                  </p>
                  <div className="mt-4 flex w-full flex-col gap-2">
                    {[
                      "Summarise this week's pipeline",
                      'Who on my team is behind on replies?',
                      'create task Call inbound leads',
                    ].map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => onSendMessage(chip)}
                        className="rounded-[8px] border border-[#ededed] bg-[#f8f8f8] px-3 py-2 text-left text-[13px] text-[#171717] transition-colors hover:bg-[#f0f0f0]"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex flex-col gap-1 rounded-[10px] px-3 py-2.5 text-[13px] leading-[19px] ${
                        m.role === 'user'
                          ? 'btn-accent ml-8 text-white'
                          : 'mr-4 border border-[#ededed] bg-[#f8f8f8] text-[#171717]'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.content}</p>
                      <span
                        className={`text-[10px] ${
                          m.role === 'user' ? 'text-white/70' : 'text-[#999999]'
                        }`}
                      >
                        {m.timestamp}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitDraft();
              }}
              className="border-t border-[#ededed] p-[12px]"
            >
              <div className="flex items-end gap-2 rounded-[8px] border border-[#e2e2e2] bg-white p-2">
                <textarea
                  rows={2}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      submitDraft();
                    }
                  }}
                  placeholder={
                    modelConnected
                      ? `Ask ${aiConfig.model} or run a CRM command...`
                      : 'Ask AI Assistant or run a command (e.g. create task...)...'
                  }
                  className="flex-1 resize-none bg-transparent text-[13px] text-[#171717] placeholder:text-[#999999] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className="btn-accent flex size-[28px] shrink-0 items-center justify-center rounded-[8px] text-white disabled:bg-[#f3f3f3] disabled:text-[#999999]"
                >
                  <ArrowUp className="size-4" />
                </button>
              </div>
            </form>
          </>
        )}
      </div>

      {/* Execution trace sub-agent thread pane */}
      {showSubAgentPane && (
        <div className="fixed inset-0 z-50 flex h-full w-full flex-col border-l border-[#e6e6e6] bg-[#fafafa] md:static md:w-[300px]">
          <div className="flex h-[43px] items-center justify-between border-b border-[#e6e6e6] px-3">
            <span className="text-[12px] font-semibold text-[#171717]">Execution Trace</span>
            <button
              type="button"
              onClick={() => setShowSubAgentPane(false)}
              className="flex size-[26px] items-center justify-center rounded-[6px] text-[#171717] hover:bg-[#ededed]"
            >
              <History className="size-3.5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            {subAgentLogs.length === 0 ? (
              <p className="pt-8 text-center text-[12px] text-[#999999]">
                AI Assistant tool calls and rule executions appear here.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {subAgentLogs.map((log, i) => (
                  <div
                    key={`${log}-${i}`}
                    className="rounded-[8px] border border-[#ededed] bg-white px-2.5 py-2 text-[12px] text-[#383838]"
                  >
                    {log}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
