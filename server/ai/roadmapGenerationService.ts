import { Type } from '@google/genai';
import { callGeminiStructured } from './client.ts';
import type { RoadmapHorizon, RoadmapPhase, TaskType } from '../../src/types/career.ts';

export interface GeneratedRoadmapTask {
  phase: RoadmapPhase;
  weekLabel: string;
  dayLabel: string;
  taskType: TaskType;
  title: string;
  outcome: string;
  dueDate: string;
  linkedSkills: string[];
  resources: { title: string; format: string }[];
}

export async function generateAdaptiveRoadmap(
  userId: string,
  input: {
    targetRole: string;
    horizon: RoadmapHorizon;
    branch: string;
    year: string;
    weeklyHours: number;
    masteredSkills: string[];
    missingSkills: string[];
    completedTaskTitles: string[];
  }
): Promise<{ planTitle: string; tasks: GeneratedRoadmapTask[] }> {
  const today = new Date();
  const baseDateIso = today.toISOString().slice(0, 10);

  const prompt = `Design an adaptive ${input.horizon} career roadmap for "${input.targetRole}".
Today's date: ${baseDateIso}.
Student context:
- Branch & Year: ${input.branch}, ${input.year}
- Weekly hours: ${input.weeklyHours} hrs/week
- Already mastered skills: ${input.masteredSkills.join(', ') || 'Foundations'}
- Priority missing skills: ${input.missingSkills.join(', ') || 'Core track stack'}
- Recently completed tasks (do NOT repeat these; advance beyond them): ${
    input.completedTaskTitles.join('; ') || 'None yet'
  }

Return 8 structured tasks spanning the ${input.horizon} horizon across:
- phases: "Foundations", "Core Depth", "Real-World Proof", "Selection Ready"
- taskType: "learning" (daily/weekly drill), "project" (build milestone), "assessment" (skill check), or "milestone" (weekly goal)
- Realistic ISO dueDate values starting after ${baseDateIso}.
- Do NOT fabricate course URLs; provide clean resource title + format only.`;

  return callGeminiStructured<{ planTitle: string; tasks: GeneratedRoadmapTask[] }>({
    userId,
    serviceName: 'roadmapGenerationService',
    contents: prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        planTitle: { type: Type.STRING },
        tasks: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              phase: {
                type: Type.STRING,
                enum: ['Foundations', 'Core Depth', 'Real-World Proof', 'Selection Ready'],
              },
              weekLabel: { type: Type.STRING },
              dayLabel: { type: Type.STRING },
              taskType: {
                type: Type.STRING,
                enum: ['learning', 'project', 'assessment', 'milestone'],
              },
              title: { type: Type.STRING },
              outcome: { type: Type.STRING },
              dueDate: { type: Type.STRING },
              linkedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              resources: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    format: { type: Type.STRING },
                  },
                  required: ['title', 'format'],
                },
              },
            },
            required: [
              'phase',
              'weekLabel',
              'dayLabel',
              'taskType',
              'title',
              'outcome',
              'dueDate',
              'linkedSkills',
              'resources',
            ],
          },
        },
      },
      required: ['planTitle', 'tasks'],
    },
  });
}

export async function askRoadmapTaskMentor(
  userId: string,
  input: {
    targetRole: string;
    taskTitle: string;
    taskOutcome: string;
    question: string;
  }
): Promise<{ answer: string; microSteps: string[] }> {
  const prompt = `A student targeting "${input.targetRole}" has a question about this roadmap task:
Task: ${input.taskTitle}
Target Outcome: ${input.taskOutcome}
Student Question: ${input.question}

Provide a clear, practical explanation and 3 concrete micro-steps they can execute today.`;

  return callGeminiStructured<{ answer: string; microSteps: string[] }>({
    userId,
    serviceName: 'roadmapTaskQuestion',
    contents: prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        answer: { type: Type.STRING },
        microSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['answer', 'microSteps'],
    },
  });
}
