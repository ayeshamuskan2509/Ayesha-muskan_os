import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Loader2,
  MessageSquare,
  Pause,
  Play,
  Plus,
  RefreshCw,
} from 'lucide-react';
import type {
  CareerOSWorkspace,
  RoadmapHorizon,
  RoadmapPhase,
  RoadmapPlan,
  RoadmapTask,
  TaskType,
} from '../types/career';
import {
  apiAddRoadmapTask,
  apiAskRoadmapTask,
  apiGenerateRoadmap,
  apiSetRoadmapStatus,
  apiUpdateRoadmapTask,
} from '../lib/api';

interface RoadmapViewProps {
  targetRole: string;
  plan: RoadmapPlan;
  tasks: RoadmapTask[];
  onWorkspaceUpdate: (ws: CareerOSWorkspace) => void;
}

const HORIZONS: RoadmapHorizon[] = ['30-day', '60-day', '90-day'];
const PHASES: RoadmapPhase[] = [
  'Foundations',
  'Core Depth',
  'Real-World Proof',
  'Selection Ready',
];

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  targetRole,
  plan,
  tasks,
  onWorkspaceUpdate,
}) => {
  const [horizon, setHorizon] = useState<RoadmapHorizon>(plan.horizon);
  const [phaseFilter, setPhaseFilter] = useState<'All' | RoadmapPhase>('All');
  const [generating, setGenerating] = useState(false);
  const [togglingPause, setTogglingPause] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newOutcome, setNewOutcome] = useState('');
  const [newPhase, setNewPhase] = useState<RoadmapPhase>('Core Depth');
  const [newType, setNewType] = useState<TaskType>('learning');
  const [newDue, setNewDue] = useState(new Date().toISOString().slice(0, 10));

  const [askingTaskId, setAskingTaskId] = useState<string | null>(null);
  const [taskQuestion, setTaskQuestion] = useState('');
  const [taskGuidance, setTaskGuidance] = useState<
    Record<string, { answer: string; microSteps: string[] }>
  >({});
  const [loadingQuestion, setLoadingQuestion] = useState(false);

  const completedCount = tasks.filter((t) => t.completed).length;
  const pct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const visibleTasks =
    phaseFilter === 'All' ? tasks : tasks.filter((t) => t.phase === phaseFilter);

  const handleRegenerate = async (selectedHorizon: RoadmapHorizon) => {
    setHorizon(selectedHorizon);
    setGenerating(true);
    setError(null);
    try {
      const res = await apiGenerateRoadmap(selectedHorizon);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const handleTogglePause = async () => {
    setTogglingPause(true);
    try {
      const nextStatus = plan.status === 'active' ? 'paused' : 'active';
      const res = await apiSetRoadmapStatus(nextStatus);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update roadmap status.');
    } finally {
      setTogglingPause(false);
    }
  };

  const handleToggleTask = async (task: RoadmapTask) => {
    try {
      const res = await apiUpdateRoadmapTask(task.id, {
        completed: !task.completed,
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update task.');
    }
  };

  const handleEditDueDate = async (taskId: string, dueDate: string) => {
    try {
      const res = await apiUpdateRoadmapTask(taskId, { dueDate });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update due date.');
    }
  };

  const handleAddCustomTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newOutcome.trim()) return;
    try {
      const res = await apiAddRoadmapTask({
        phase: newPhase,
        weekLabel: 'Custom Sprint',
        dayLabel: 'Focused Task',
        taskType: newType,
        title: newTitle.trim(),
        outcome: newOutcome.trim(),
        dueDate: newDue,
      });
      onWorkspaceUpdate(res.workspace);
      setNewTitle('');
      setNewOutcome('');
      setShowAdd(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add task.');
    }
  };

  const handleAskTask = async (e: React.FormEvent, taskId: string) => {
    e.preventDefault();
    if (!taskQuestion.trim()) return;
    setLoadingQuestion(true);
    try {
      const res = await apiAskRoadmapTask(taskId, taskQuestion.trim());
      setTaskGuidance((prev) => ({ ...prev, [taskId]: res.guidance }));
      setTaskQuestion('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to get task guidance.');
    } finally {
      setLoadingQuestion(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-indigo-700">
            Personalized AI Career Roadmap · {plan.horizon} · {plan.status}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            {plan.title}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Adaptive 30/60/90-day milestones for <span className="font-medium text-slate-900">{targetRole}</span>. Regenerating automatically advances past your completed tasks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {HORIZONS.map((h) => (
              <button
                key={h}
                type="button"
                disabled={generating}
                onClick={() => handleRegenerate(h)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  horizon === h
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {h}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={togglingPause}
            onClick={handleTogglePause}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {plan.status === 'active' ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                Resume
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowAdd((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Task
          </button>

          <button
            type="button"
            disabled={generating}
            onClick={() => handleRegenerate(horizon)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-medium text-white hover:bg-[#3730A3] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {generating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Adapting...
              </>
            ) : (
              <>
                <RefreshCw className="h-3.5 w-3.5" />
                Adapt Roadmap
              </>
            )}
          </button>
        </div>
      </div>

      {/* Progress Strip */}
      <div className="grid grid-cols-3 gap-6 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <div className="text-xs text-slate-500">Roadmap Progress</div>
          <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
            {pct}%
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Tasks Completed</div>
          <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
            {completedCount} / {tasks.length}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Plan Status</div>
          <div className="mt-1 text-sm font-semibold text-slate-900 capitalize">
            {plan.status} · {plan.horizon}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleAddCustomTask}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="text-sm font-semibold text-slate-900">
            Add Custom Roadmap Task
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <select
              value={newPhase}
              onChange={(e) => setNewPhase(e.target.value as RoadmapPhase)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
            >
              {PHASES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as TaskType)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
            >
              <option value="learning">Learning Task</option>
              <option value="project">Project Milestone</option>
              <option value="assessment">Assessment Checkpoint</option>
              <option value="milestone">Weekly Milestone</option>
            </select>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Task title"
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
            />
            <input
              type="date"
              value={newDue}
              onChange={(e) => setNewDue(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono focus:border-indigo-600 focus:outline-none"
            />
          </div>
          <input
            type="text"
            required
            value={newOutcome}
            onChange={(e) => setNewOutcome(e.target.value)}
            placeholder="Expected deliverable or measurable outcome"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              Save Task
            </button>
          </div>
        </form>
      )}

      {/* Phase Filter */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
        {(['All', ...PHASES] as const).map((ph) => (
          <button
            key={ph}
            type="button"
            onClick={() => setPhaseFilter(ph)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              phaseFilter === ph
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {ph}
          </button>
        ))}
      </div>

      {/* Tasks List */}
      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {visibleTasks.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No tasks in this phase. Add a custom task or adapt your roadmap.
          </div>
        ) : (
          visibleTasks.map((task) => (
            <div key={task.id} className="p-5 space-y-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => handleToggleTask(task)}
                    aria-label={`Mark ${task.title} complete`}
                    className="mt-0.5 shrink-0 text-slate-400 hover:text-indigo-600"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-[#16A34A]" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>

                  <div className="space-y-1">
                    <div className="text-xs text-slate-500">
                      <span>{task.phase}</span>
                      <span> · </span>
                      <span className="font-mono">{task.weekLabel}</span>
                      <span> · </span>
                      <span className="capitalize">{task.taskType}</span>
                      {task.linkedSkills.length > 0 && (
                        <>
                          <span> · </span>
                          <span>{task.linkedSkills.join(' / ')}</span>
                        </>
                      )}
                    </div>
                    <h3
                      className={`text-sm font-semibold ${
                        task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600">
                      {task.outcome}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 pl-8 sm:pl-0 shrink-0">
                  <input
                    type="date"
                    value={task.dueDate}
                    onChange={(e) => handleEditDueDate(task.id, e.target.value)}
                    aria-label={`Due date for ${task.title}`}
                    className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-mono text-slate-700 focus:border-indigo-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setAskingTaskId((cur) => (cur === task.id ? null : task.id))
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <MessageSquare className="h-3 w-3" />
                    Ask Gemini
                  </button>
                </div>
              </div>

              {askingTaskId === task.id && (
                <div className="ml-8 rounded-lg border border-indigo-100 bg-slate-50 p-4 space-y-3">
                  <form
                    onSubmit={(e) => handleAskTask(e, task.id)}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={taskQuestion}
                      onChange={(e) => setTaskQuestion(e.target.value)}
                      placeholder="Ask how to approach, debug, or scope this specific task..."
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-indigo-600 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={loadingQuestion || !taskQuestion.trim()}
                      className="rounded-lg bg-[#4338CA] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#3730A3] disabled:opacity-50 whitespace-nowrap"
                    >
                      {loadingQuestion ? 'Thinking...' : 'Ask'}
                    </button>
                  </form>

                  {taskGuidance[task.id] && (
                    <div className="space-y-2 text-xs text-slate-700">
                      <p className="leading-relaxed">{taskGuidance[task.id].answer}</p>
                      <ul className="space-y-1 text-slate-800">
                        {taskGuidance[task.id].microSteps.map((st, idx) => (
                          <li key={idx}>
                            <span className="font-mono text-indigo-700">0{idx + 1}. </span>
                            {st}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
