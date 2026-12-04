import { Type } from '@google/genai';
import { callGeminiStructured } from './client.ts';

export async function generatePlacementDrillQuestion(
  userId: string,
  input: {
    track: 'Technical' | 'HR' | 'Profile-Based';
    topic: string;
    targetRole: string;
    projectsSummary: string;
    skillsSummary: string;
  }
): Promise<{
  question: string;
  focusArea: string;
  keyRubricPoints: string[];
}> {
  const prompt = `Generate 1 realistic ${input.track} interview question on "${input.topic}" for a candidate targeting "${input.targetRole}".
Candidate skills: ${input.skillsSummary}
Candidate projects: ${input.projectsSummary}

If track is "Profile-Based" or "Technical", reference their actual projects or core CS fundamentals (DSA, DBMS, OS, CN, OOP).
If track is "HR", ask a behavioral/situational question requiring structured STAR reasoning.
Return the question, focusArea, and 3 keyRubricPoints interviewers evaluate.`;

  return callGeminiStructured<{
    question: string;
    focusArea: string;
    keyRubricPoints: string[];
  }>({
    userId,
    serviceName: 'mockInterviewQuestion',
    contents: prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        question: { type: Type.STRING },
        focusArea: { type: Type.STRING },
        keyRubricPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['question', 'focusArea', 'keyRubricPoints'],
    },
  });
}

export async function evaluateMockInterviewAnswer(
  userId: string,
  input: {
    interviewType: string;
    topic: string;
    targetRole: string;
    question: string;
    candidateAnswer: string;
    projectsSummary: string;
  }
): Promise<{
  score: number;
  clarityFeedback: string;
  technicalDepthFeedback: string;
  revisedSampleAnswer: string;
  nextFollowUpQuestion: string;
}> {
  const prompt = `Evaluate this candidate's ${input.interviewType} interview response for "${input.targetRole}" (Topic: ${input.topic}).
Question: "${input.question}"
Candidate Answer: "${input.candidateAnswer}"
Candidate Projects Context: ${input.projectsSummary}

Score honestly from 0 to 100 based on technical accuracy, structure, depth, and clarity (do not inflate vague or one-line answers).
Provide:
- score (integer 0-100)
- clarityFeedback
- technicalDepthFeedback
- revisedSampleAnswer (concrete stronger answer grounded in their background)
- nextFollowUpQuestion.`;

  return callGeminiStructured<{
    score: number;
    clarityFeedback: string;
    technicalDepthFeedback: string;
    revisedSampleAnswer: string;
    nextFollowUpQuestion: string;
  }>({
    userId,
    serviceName: 'mockInterviewEvaluation',
    contents: prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        score: { type: Type.INTEGER },
        clarityFeedback: { type: Type.STRING },
        technicalDepthFeedback: { type: Type.STRING },
        revisedSampleAnswer: { type: Type.STRING },
        nextFollowUpQuestion: { type: Type.STRING },
      },
      required: [
        'score',
        'clarityFeedback',
        'technicalDepthFeedback',
        'revisedSampleAnswer',
        'nextFollowUpQuestion',
      ],
    },
  });
}
