import { useEffect, useRef, useState } from 'react';
import { History, ArrowUp, PanelRightClose, PanelRightOpen, Plus, X } from 'lucide-react';
import { figmaAssets } from '../assets/figma';
import type { UserProfile } from '../config/appConfig';
import type { FlowMessage } from '../types/crm';

interface FlowDrawerProps {
  open: boolean;
  profile: UserProfile;
  consentStatus: 'pending' | 'accepted' | 'rejected';
  messages: FlowMessage[];
  onChangeConsent: (status: 'pending' | 'accepted' | 'rejected') => void;
  onSendMessage: (text: string) => void;
  onClearMessages: () => void;
  onClose: () => void;
}

export function FlowDrawer({
  open,
  profile,
  consentStatus,
  messages,
  onChangeConsent,
  onSendMessage,
  onClearMessages,
  onClose,
}: FlowDrawerProps) {
  const [showSubAgentPane, setShowSubAgentPane] = useState(false);
  const [showProcessors, setShowProcessors] = useState(false);
  const [customProviderUrl, setCustomProviderUrl] = useState('https://api.openai.com/v1');
  const [customModel, setCustomModel] = useState('gpt-4.1-mini');
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  if (!open) return null;

  const submitDraft = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setDraft('');
  };

  return (
    <aside className="flex h-full shrink-0 border-l border-[#ededed] bg-white">
      <div className="flex h-full w-[420px] flex-col bg-white">
        {/* Top bar */}
        <div className="flex h-[43px] shrink-0 items-center justify-between border-b border-[#e6e6e6] px-[12px]">
          <span className="pl-1 text-[13px] font-medium text-[#171717]">Flow</span>
          <div className="flex items-center gap-[4px]">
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
              title="Toggle sub-agent thread"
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
              title="Close Flow"
              className="flex size-[28px] items-center justify-center rounded-[8px] text-[#171717] transition-colors hover:bg-[#f3f3f3]"
            >
              <X className="size-[16px]" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Body */}
        {consentStatus === 'pending' && (
          <div className="flex flex-1 flex-col items-center px-[20px] pt-[142px] text-center">
            <img alt="Flow" src={figmaAssets.flow.logo} className="size-[28px]" />
            <h2 className="mt-[16px] text-[18px] font-semibold leading-[24.3px] tracking-[0.18px] text-[#0f0f0f]">
              Good evening, {profile.shortName}
            </h2>
            <p className="mt-[6px] max-w-[360px] text-[14px] leading-[21px] tracking-[0.28px] text-[#525252]">
              Flow uses a third-party inference provider for its AI features. See the{' '}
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
                <p className="mt-1">• Inference Gateway (Zero data retention)</p>
                <p>• Regional Embeddings Worker (EU/US)</p>
              </div>
            )}
            <div className="mt-[24px] flex items-center justify-center gap-[8px]">
              <button
                type="button"
                onClick={() => onChangeConsent('accepted')}
                className="flex h-[28px] items-center justify-center rounded-[8px] bg-[#171717] px-[10px] text-[14px] tracking-[0.28px] text-white transition-colors hover:bg-[#2b2b2b]"
              >
                I understand, continue
              </button>
              <button
                type="button"
                onClick={() => onChangeConsent('rejected')}
                className="flex h-[28px] items-center justify-center rounded-[8px] bg-[#f3f3f3] px-[10px] text-[14px] tracking-[0.28px] text-[#171717] transition-colors hover:bg-[#e6e6e6]"
              >
                Reject
              </button>
            </div>
            <p className="mt-[12px] text-[13px] leading-[17.55px] tracking-[0.26px] text-[#7c7c7c]">
              Reject to connect your own provider instead.
            </p>
          </div>
        )}

        {consentStatus === 'rejected' && (
          <div className="flex flex-1 flex-col justify-center px-[24px]">
            <div className="rounded-[12px] border border-[#ededed] bg-[#fafafa] p-4">
              <div className="flex items-center gap-2">
                <img alt="" src={figmaAssets.flow.logo} className="size-5" />
                <h3 className="text-[15px] font-semibold text-[#0f0f0f]">
                  Connect Custom Provider
                </h3>
              </div>
              <p className="mt-1.5 text-[13px] text-[#525252]">
                Route Flow requests through your own OpenAI-compatible endpoint.
              </p>
              <div className="mt-4 flex flex-col gap-3">
                <label className="flex flex-col gap-1 text-[12px] font-medium text-[#525252]">
                  Endpoint URL
                  <input
                    type="text"
                    value={customProviderUrl}
                    onChange={(e) => setCustomProviderUrl(e.target.value)}
                    className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[13px] text-[#171717] focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[12px] font-medium text-[#525252]">
                  Model ID
                  <input
                    type="text"
                    value={customModel}
                    onChange={(e) => setCustomModel(e.target.value)}
                    className="h-[32px] rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[13px] text-[#171717] focus:outline-none"
                  />
                </label>
                <div className="mt-1 flex gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeConsent('accepted')}
                    className="h-[30px] flex-1 rounded-[8px] bg-[#171717] text-[13px] font-medium text-white hover:bg-[#2b2b2b]"
                  >
                    Save & Start Flow
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeConsent('pending')}
                    className="h-[30px] rounded-[8px] bg-[#f3f3f3] px-3 text-[13px] text-[#171717] hover:bg-[#e7e7e7]"
                  >
                    Back
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {consentStatus === 'accepted' && (
          <>
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-[20px] py-[16px]">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <img alt="Flow" src={figmaAssets.flow.logo} className="size-[28px]" />
                  <h3 className="mt-3 text-[16px] font-semibold text-[#0f0f0f]">
                    Ask Flow anything about your CRM
                  </h3>
                  <p className="mt-1 max-w-[300px] text-[13px] text-[#525252]">
                    Summarize deals, check follow-ups, or inspect team activity.
                  </p>
                  <div className="mt-4 flex w-full flex-col gap-2">
                    {[
                      "Summarise this week's pipeline",
                      'Who on my team is behind on replies?',
                      'Which deals have stalled?',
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
                          ? 'ml-8 bg-[#171717] text-white'
                          : 'mr-4 border border-[#ededed] bg-[#f8f8f8] text-[#171717]'
                      }`}
                    >
                      <p>{m.content}</p>
                      <span
                        className={`text-[10px] ${
                          m.role === 'user' ? 'text-white/60' : 'text-[#999999]'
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
                  placeholder="Ask Flow..."
                  className="flex-1 resize-none bg-transparent text-[13px] text-[#171717] placeholder:text-[#999999] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className="flex size-[28px] shrink-0 items-center justify-center rounded-[8px] bg-[#171717] text-white disabled:bg-[#f3f3f3] disabled:text-[#999999]"
                >
                  <ArrowUp className="size-4" />
                </button>
              </div>
            </form>
          </>
        )}
      </div>

      {/* Sub-agent thread pane from Figma */}
      {showSubAgentPane && (
        <div className="relative flex h-full w-[320px] flex-col items-center justify-center border-l border-[#e6e6e6] bg-white px-[24px]">
          <button
            type="button"
            onClick={() => setShowSubAgentPane(false)}
            className="absolute right-[8px] top-[6px] flex size-[28px] items-center justify-center rounded-[8px] text-[#171717] hover:bg-[#f3f3f3]"
          >
            <History className="size-4" />
          </button>
          <p className="text-center text-[13px] leading-[17.55px] tracking-[0.26px] text-[#999999]">
            A sub-agent's thread opens here.
          </p>
        </div>
      )}
    </aside>
  );
}
