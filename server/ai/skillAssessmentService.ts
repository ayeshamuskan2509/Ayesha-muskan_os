import { Type } from '@google/genai';
import { callGeminiStructured } from './client.ts';
import type {
  AssessmentCategory,
  AssessmentQuestion,
  SkillStudyPlan,
} from '../../src/types/career.ts';

export async function generateAssessmentQuestions(
  userId: string,
  input: {
    category: AssessmentCategory;
    topic: string;
    targetRole: string;
    questionCount?: number;
  }
): Promise<AssessmentQuestion[]> {
  const count = Math.min(8, Math.max(4, input.questionCount ?? 5));
  const prompt = `Create a rigorous ${count}-question ${input.category} assessment on the topic "${input.topic}" for a student targeting "${input.targetRole}".
Category guidance:
- Technical: practical coding logic, complexity, debugging, APIs, databases, or OS/OOP concepts.
- Aptitude: quantitative reasoning, probability, logical deduction, or verbal comprehension.
- Communication: workplace clarity, technical explanation, conflict resolution, and concise stakeholder writing.
- Domain: architecture, trade-offs, and production best practices specific to ${input.targetRole}.

Each question must have 4 unambiguous options, a 0-based correctIndex, a concise explanation, and a short skillTag.`;

  return callGeminiStructured<AssessmentQuestion[]>({
    userId,
    serviceName: 'skillAssessmentService',
    contents: prompt,
    responseSchema: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          question: { type: Type.STRING },
          options: { type: Type.ARRAY, items: { type: Type.STRING } },
          correctIndex: { type: Type.INTEGER },
          explanation: { type: Type.STRING },
          skillTag: { type: Type.STRING },
        },
        required: ['id', 'question', 'options', 'correctIndex', 'explanation', 'skillTag'],
      },
    },
  });
}

export async function generateSkillStudySprint(
  userId: string,
  input: {
    skillName: string;
    targetRole: string;
    currentSkills: string[];
  }
): Promise<SkillStudyPlan> {
  const prompt = `Create a focused study sprint for "${input.skillName}" tailored to "${input.targetRole}".
Student already knows: ${input.currentSkills.join(', ') || 'Basic programming'}.
Do NOT invent fake URLs—omit URLs or reference only official canonical documentation names.
Include objective, 4 coreConcepts, 1 hands-on practiceExercise, 3 resource suggestions (title, format, duration), and 3 diagnosticQuiz questions.`;

  return callGeminiStructured<SkillStudyPlan>({
    userId,
    serviceName: 'skillStudySprint',
    contents: prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        objective: { type: Type.STRING },
        coreConcepts: { type: Type.ARRAY, items: { type: Type.STRING } },
        practiceExercise: { type: Type.STRING },
        resources: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              format: { type: Type.STRING },
              duration: { type: Type.STRING },
            },
            required: ['title', 'format', 'duration'],
          },
        },
        diagnosticQuiz: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctIndex: { type: Type.INTEGER },
              explanation: { type: Type.STRING },
            },
            required: ['question', 'options', 'correctIndex', 'explanation'],
          },
        },
      },
      required: [
        'objective',
        'coreConcepts',
        'practiceExercise',
        'resources',
        'diagnosticQuiz',
      ],
    },
  });
}
