import { Type } from '@google/genai';
import { callGeminiStructured } from './client.ts';
import type { DifficultyLevel, ProjectAIReview } from '../../src/types/career.ts';

export interface GeneratedProjectBlueprint {
  title: string;
  difficulty: DifficultyLevel;
  summary: string;
  problemStatement: string;
  architectureNotes: string;
  learningObjectives: string[];
  evaluationCriteria: string[];
  stack: string[];
  linkedSkills: string[];
  milestoneLabels: string[];
  resumeBullets: string[];
}

export async function generateProjectBlueprint(
  userId: string,
  input: {
    targetRole: string;
    difficulty: DifficultyLevel;
    skillsToPractice: string[];
    focusDomain: string;
  }
): Promise<GeneratedProjectBlueprint> {
  const prompt = `Design a ${input.difficulty}-level portfolio-grade engineering project for a student targeting "${input.targetRole}".
Skills to practice: ${input.skillsToPractice.join(', ') || 'TypeScript, API Design, Databases'}
Domain focus: ${input.focusDomain}

Avoid cliché toy clones. Include clear learning objectives, 4 step-by-step build milestones, measurable evaluation criteria, and honest starter resume bullets (using placeholders only if metrics aren't yet measured).`;

  return callGeminiStructured<GeneratedProjectBlueprint>({
    userId,
    serviceName: 'projectRecommendationService',
    contents: prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        difficulty: {
          type: Type.STRING,
          enum: ['Beginner', 'Intermediate', 'Advanced'],
        },
        summary: { type: Type.STRING },
        problemStatement: { type: Type.STRING },
        architectureNotes: { type: Type.STRING },
        learningObjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
        evaluationCriteria: { type: Type.ARRAY, items: { type: Type.STRING } },
        stack: { type: Type.ARRAY, items: { type: Type.STRING } },
        linkedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
        milestoneLabels: { type: Type.ARRAY, items: { type: Type.STRING } },
        resumeBullets: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: [
        'title',
        'difficulty',
        'summary',
        'problemStatement',
        'architectureNotes',
        'learningObjectives',
        'evaluationCriteria',
        'stack',
        'linkedSkills',
        'milestoneLabels',
        'resumeBullets',
      ],
    },
  });
}

export async function reviewStudentProject(
  userId: string,
  input: {
    targetRole: string;
    title: string;
    summary: string;
    problemStatement: string;
    architectureNotes: string;
    stack: string[];
    repoUrl?: string;
  }
): Promise<Omit<ProjectAIReview, 'reviewedAt'>> {
  const prompt = `Act as a senior software engineer reviewing a student's project for "${input.targetRole}" readiness.
Project: ${input.title}
Stack: ${input.stack.join(', ')}
Summary: ${input.summary}
Problem Statement: ${input.problemStatement}
Architecture Notes: ${input.architectureNotes}
Repository provided: ${input.repoUrl ? 'Yes' : 'Not linked yet'}

Give honest, constructive engineering feedback:
- 2–3 concrete strengths
- 2–3 architecture or production-readiness gaps (edge cases, testing, auth, indexing, observability)
- 3 prioritized next improvements.`;

  return callGeminiStructured<Omit<ProjectAIReview, 'reviewedAt'>>({
    userId,
    serviceName: 'projectReviewService',
    contents: prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
        architectureGaps: { type: Type.ARRAY, items: { type: Type.STRING } },
        nextImprovements: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['strengths', 'architectureGaps', 'nextImprovements'],
    },
  });
}
