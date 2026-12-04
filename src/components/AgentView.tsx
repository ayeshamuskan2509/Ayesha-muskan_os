import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Loader2, Send, X } from 'lucide-react';
import type {
  AgentMessage,
  CareerOSWorkspace,
  ModuleId,
} from '../types/career';
import { apiApplyMentorAction, apiMentorChat } from '../lib/api';

interface AgentViewProps {
  workspace: CareerOSWorkspace;
  messages: AgentMessage[];
  activeModule: ModuleId;
  geminiConfigured?: boolean;
  onMessagesUpdate: (messages: AgentMessage[]) => void;
  onActionApplied: (
    workspace: CareerOSWorkspace,
    messages: AgentMessage[],
    label: string
  ) => void;
  compactDrawer?: boolean;
  onCloseDrawer?: () => void;
}

const SUGGESTED_PROMPTS = [
  'What is the highest-impact thing I should finish in the next 14 days based on my readiness gaps?',
  'Suggest a focused project blueprint that closes my top missing skill gap and add it to Project Lab.',
  'Create a roadmap task to prepare for upcoming interviews and link my core skills.',
];

export const AgentView: React.FC<AgentViewProps> = ({
  workspace,
  messages,
  activeModule,
  geminiConfigured = true,
  onMessagesUpdate,
  onActionApplied,
  compactDrawer = false,
  onCloseDrawer,
}) => {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  const completedTasks = workspace.roadmapTasks.filter((t) => t.completed).length;
  const masteredSkills = workspace.skills.filter(
    (s) => s.status === 'mastered'
  ).length;
  const shippedProjects = workspace.projects.filter(
    (p) => p.status === 'shipped'
  ).length;

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || sending) return;

    setInput('');
    setSending(true);
    setError(null);

    try {
      const res = await apiMentorChat({
        message: trimmed,
        activeModule,
      });
      onMessagesUpdate(res.mentorMessages);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Career Mentor failed to respond.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendPrompt(input);
  };

  const handleApplyAction = async (
    messageId: string,
    actionId: string,
    label: string
  ) => {
    setApplyingId(actionId);
    setError(null);
    try {
      const res = await apiApplyMentorAction({ messageId, actionId });
      onActionApplied(res.workspace, res.mentorMessages, label);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not apply mentor action.'
      );
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div
      className={
        compactDrawer ? 'flex h-full flex-col bg-white' : 'space-y-6'
      }
    >
      {/* Header */}
      {compactDrawer ? (
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 shrink-0">
          <div>
            <div className="text-xs text-slate-500">Connected Career Agent</div>
            <h2 className="text-base font-semibold text-slate-900">
              AI Career Mentor
            </h2>
          </div>
          {onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="Close Career Mentor drawer"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="border-b border-slate-200 pb-6">
          <p className="text-xs font-medium text-indigo-700">
            AI Career Mentor · Connected Career Intelligence
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Context-aware guidance connected across your entire CareerOS
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
            Reads your live Career Readiness score, assessments, roadmap tasks, projects, resume audit, and applications—and lets you apply structured updates in one click.
          </p>
        </div>
      )}

      {/* Connected Context Strip */}
      <div
        className={
          compactDrawer
            ? 'border-b border-slate-200 bg-slate-50/70 px-5 py-3 text-xs text-slate-600 shrink-0'
            : 'grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-4'
        }
      >
        {compactDrawer ? (
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
            <span className="font-medium text-slate-900">
              {workspace.profile.targetRole}
            </span>
            <span className="text-slate-300">·</span>
            <span>Readiness {workspace.readiness.overallScore}/100</span>
            <span className="text-slate-300">·</span>
            <span>
              {completedTasks}/{workspace.roadmapTasks.length} tasks
            </span>
          </div>
        ) : (
          <>
            <div>
              <div className="text-xs text-slate-500">Target Role</div>
              <div className="mt-1 text-sm font-semibold text-slate-900 truncate">
                {workspace.profile.targetRole}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Readiness Score</div>
              <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {workspace.readiness.overallScore} / 100
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Roadmap Progress</div>
              <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {completedTasks} / {workspace.roadmapTasks.length} tasks
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Skills &amp; Projects</div>
              <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {masteredSkills}/{workspace.skills.length} skills · {shippedProjects}/{workspace.projects.length} shipped
              </div>
            </div>
          </>
        )}
      </div>

      {/* Conversation Thread */}
      <div
        className={
          compactDrawer
            ? 'flex flex-1 flex-col min-h-0'
            : 'rounded-xl border border-slate-200 bg-white flex flex-col min-h-[480px]'
        }
      >
        <div
          className={
            compactDrawer
              ? 'flex-1 overflow-y-auto px-5 py-4 space-y-5'
              : 'flex-1 overflow-y-auto p-6 space-y-6 max-h-[540px]'
          }
        >
          {messages.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center text-xs text-slate-500">
              Ask a career, roadmap, skill-gap, project, or interview preparation question below to start a persisted session with your AI Career Mentor.
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div className="mb-1 text-[11px] text-slate-400">
                  {msg.role === 'user' ? workspace.profile.name : 'CareerOS Mentor'} ·{' '}
                  {msg.timestamp.slice(0, 16).replace('T', ' ')}
                </div>
                <div
                  className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#0F172A] text-white'
                      : 'border border-slate-200 bg-slate-50/60 text-slate-800'
                  }`}
                >
                  {msg.content}
                </div>

                {msg.actions && msg.actions.length > 0 && (
                  <div className="mt-3 w-full max-w-[90%] space-y-2">
                    {msg.actions.map((act) => {
                      const isBusy = applyingId === act.id;
                      return (
                        <div
                          key={act.id}
                          className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="space-y-0.5">
                            <div className="text-xs font-semibold text-slate-900">
                              {act.label}
                            </div>
                            <div className="text-xs text-slate-600">
                              {act.summary}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={act.applied || isBusy}
                            onClick={() =>
                              handleApplyAction(msg.id, act.id, act.label)
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                              act.applied
                                ? 'bg-emerald-50 text-[#16A34A] border border-emerald-200'
                                : 'bg-[#4338CA] text-white hover:bg-[#3730A3] disabled:opacity-60'
                            }`}
                          >
                            {act.applied ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Applied
                              </>
                            ) : isBusy ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Applying...
                              </>
                            ) : (
                              <>
                                Apply to CareerOS
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4338CA]" />
              Analyzing your workspace records and preparing guidance...
            </div>
          )}
          <div ref={threadEndRef} />
        </div>

        {/* Prompt Suggestions + Input */}
        <div
          className={
            compactDrawer
              ? 'border-t border-slate-200 p-4 space-y-3 shrink-0 bg-white'
              : 'border-t border-slate-200 p-5 space-y-3 bg-slate-50/40 rounded-b-xl'
          }
        >
          {!geminiConfigured && (
            <div
              role="status"
              className="rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs text-amber-900"
            >
              Gemini AI is optional and currently unconfigured (<code className="font-mono">GEMINI_API_KEY</code> is not set). All manual CareerOS tracking remains active.
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={sending || !geminiConfigured}
                onClick={() => sendPrompt(prompt)}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-600 hover:border-indigo-300 hover:text-slate-900 text-left disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              disabled={!geminiConfigured}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                geminiConfigured
                  ? 'Ask about your roadmap, skill gaps, projects, or interviews...'
                  : 'Configure GEMINI_API_KEY in server environment to enable AI chat'
              }
              aria-label="Message AI Career Mentor"
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || !input.trim() || !geminiConfigured}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#3730A3] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  Send
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
