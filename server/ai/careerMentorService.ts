import { Type } from '@google/genai';
import { callGeminiStructured } from './client.ts';
import type { AgentAction, CareerOSWorkspace, ModuleId } from '../../src/types/career.ts';

export async function runCareerMentorTurn(
  userId: string,
  input: {
    message: string;
    workspace: CareerOSWorkspace;
    activeModule: ModuleId;
  }
): Promise<{ reply: string; actions: AgentAction[] }> {
  const { workspace } = input;

  // Strip PII (no email, no user ID) before sending context to Gemini
  const safeContext = {
    activeModule: input.activeModule,
    student: {
      branch: workspace.profile.branch,
      degree: workspace.profile.degree,
      year: workspace.profile.year,
      targetRole: workspace.profile.targetRole,
      weeklyHours: workspace.profile.weeklyHours,
      shortTermGoal: workspace.profile.shortTermGoal,
      longTermGoal: workspace.profile.longTermGoal,
    },
    readiness: {
      overallScore: workspace.readiness.overallScore,
      assessedDimensions: `${workspace.readiness.assessedDimensionsCount}/${workspace.readiness.totalDimensionsCount}`,
      dimensions: workspace.readiness.dimensions.map((d) => ({
        label: d.label,
        score: d.score,
        status: d.statusLabel,
      })),
    },
    roadmap: {
      title: workspace.roadmapPlan.title,
      horizon: workspace.roadmapPlan.horizon,
      status: workspace.roadmapPlan.status,
      completedTasks: workspace.roadmapTasks.filter((t) => t.completed).length,
      totalTasks: workspace.roadmapTasks.length,
      upcomingTasks: workspace.roadmapTasks
        .filter((t) => !t.completed)
        .slice(0, 4)
        .map((t) => `${t.weekLabel}: ${t.title} (${t.taskType})`),
    },
    skills: workspace.skills.map((s) => ({
      name: s.name,
      status: s.status,
      proficiency: s.proficiencyLevel,
      target: s.targetLevel,
      priority: s.priority,
    })),
    projects: workspace.projects.map((p) => ({
      title: p.title,
      difficulty: p.difficulty,
      status: p.status,
      stack: p.stack,
    })),
    applications: workspace.jobs.map((j) => ({
      role: j.role,
      company: j.company,
      stage: j.stage,
    })),
  };

  const prompt = `You are the CareerOS AI Career Mentor — a grounded, strategic mentor connected to the student's live CareerOS database.

Live CareerOS State (no PII):
${JSON.stringify(safeContext, null, 2)}

Student's question or request:
"${input.message}"

Respond clearly and specifically, citing their actual readiness gaps, pending roadmap tasks, skills, or projects.
Whenever useful, include 1 to 3 executable CareerOS actions the student can apply with one click:
Allowed action types and exact payloadJson shapes:
- ADD_SKILL: { "name": string, "category": "Core"|"Applied"|"Tooling"|"Communication", "hoursEstimate": number, "whyItMatters": string }
- ADD_ROADMAP_TASK: { "phase": "Foundations"|"Core Depth"|"Real-World Proof"|"Selection Ready", "weekLabel": string, "dayLabel": string, "taskType": "learning"|"project"|"assessment"|"milestone", "title": string, "outcome": string }
- ADD_PROJECT: { "title": string, "difficulty": "Beginner"|"Intermediate"|"Advanced", "summary": string, "problemStatement": string, "architectureNotes": string, "stack": string[], "linkedSkills": string[] }
- SET_TARGET_ROLE: { "targetRole": string }
- UPDATE_HEADLINE: { "headline": string }
- SAVE_OPPORTUNITY: { "opportunityId": string }
- ADD_JOB_TARGET: { "role": string, "company": string, "type": "Internship"|"Full-Time", "location": string, "compensation": string, "requiredSkills": string[], "jdSummary": string }`;

  const parsed = await callGeminiStructured<{
    reply: string;
    actions: {
      type: AgentAction['type'];
      label: string;
      summary: string;
      payloadJson: string;
    }[];
  }>({
    userId,
    serviceName: 'careerMentorService',
    contents: prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        reply: { type: Type.STRING },
        actions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              type: {
                type: Type.STRING,
                enum: [
                  'ADD_SKILL',
                  'ADD_ROADMAP_TASK',
                  'ADD_PROJECT',
                  'SET_TARGET_ROLE',
                  'UPDATE_HEADLINE',
                  'SAVE_OPPORTUNITY',
                  'ADD_JOB_TARGET',
                ],
              },
              label: { type: Type.STRING },
              summary: { type: Type.STRING },
              payloadJson: { type: Type.STRING },
            },
            required: ['type', 'label', 'summary', 'payloadJson'],
          },
        },
      },
      required: ['reply', 'actions'],
    },
  });

  const actions: AgentAction[] = (parsed.actions ?? []).map((act, idx) => {
    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(act.payloadJson || '{}');
    } catch {
      payload = {};
    }
    return {
      id: `act-${Date.now()}-${idx}`,
      type: act.type,
      label: act.label,
      summary: act.summary,
      payload,
      applied: false,
    };
  });

  return {
    reply: parsed.reply,
    actions,
  };
}
