import { Type } from '@google/genai';
import { callGeminiStructured } from './client.ts';
import type { DiscoverTrack, NextBestMove, ReadinessReport, StudentProfile } from '../../src/types/career.ts';

export async function generateCareerRecommendations(
  userId: string,
  input: {
    degree: string;
    branch: string;
    year: string;
    existingSkills: string[];
    interests: string[];
    strengths: string[];
    preferences: string[];
    experienceSummary: string;
    shortTermGoal: string;
    longTermGoal: string;
    clarityQuestion: string;
  }
): Promise<DiscoverTrack[]> {
  const prompt = `You are a senior career strategist advising a college student or early-career engineer.
Analyze their background (no PII provided):
- Degree & Branch: ${input.degree} in ${input.branch} (${input.year})
- Current Technical Skills: ${input.existingSkills.join(', ') || 'Foundational programming'}
- Interests: ${input.interests.join(', ') || 'Software Systems, AI'}
- Strengths: ${input.strengths.join(', ') || 'Problem solving'}
- Preferences: ${input.preferences.join(', ') || 'Product engineering'}
- Existing Experience: ${input.experienceSummary || 'Academic projects'}
- Short-Term Goal: ${input.shortTermGoal || 'Land a strong software/AI internship'}
- Long-Term Goal: ${input.longTermGoal || 'Grow into a senior product systems engineer'}
- Specific Question: ${input.clarityQuestion}

Recommend 3 distinct, realistic career paths. For each career path, clearly separate:
- matchedSkills (skills the student already has from their current list)
- missingSkills (critical skills they still need to learn)
- suggestedProjects (2 realistic capstone builds)
- learningFocus (3 concrete topics)
- industryDemand (grounded hiring outlook without inventing fake salary numbers)
- nextSteps (2 immediate next actions).`;

  return callGeminiStructured<DiscoverTrack[]>({
    userId,
    serviceName: 'careerRecommendationService',
    contents: prompt,
    responseSchema: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          tagline: { type: Type.STRING },
          fitReason: { type: Type.STRING },
          dayInLife: { type: Type.STRING },
          requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          matchedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestedProjects: { type: Type.ARRAY, items: { type: Type.STRING } },
          learningFocus: { type: Type.ARRAY, items: { type: Type.STRING } },
          industryDemand: { type: Type.STRING },
          nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'id',
          'title',
          'tagline',
          'fitReason',
          'dayInLife',
          'requiredSkills',
          'matchedSkills',
          'missingSkills',
          'suggestedProjects',
          'learningFocus',
          'industryDemand',
          'nextSteps',
        ],
      },
    },
  });
}

export async function generateNextBestCareerMove(
  userId: string,
  context: {
    profile: Pick<StudentProfile, 'branch' | 'year' | 'targetRole' | 'weeklyHours'>;
    readiness: ReadinessReport;
    pendingTasksCount: number;
    shippedProjectsCount: number;
    unassessedDimensions: string[];
  }
): Promise<NextBestMove> {
  const prompt = `Analyze this student's current CareerOS state and identify their single highest-leverage next move today.
Context:
- Branch & Year: ${context.profile.branch}, ${context.profile.year}
- Target Role: ${context.profile.targetRole}
- Overall Readiness Score: ${context.readiness.overallScore}/100 (${context.readiness.assessedDimensionsCount}/${context.readiness.totalDimensionsCount} dimensions assessed)
- Unassessed Dimensions: ${context.unassessedDimensions.join(', ') || 'None'}
- Pending Roadmap Tasks: ${context.pendingTasksCount}
- Shipped Projects: ${context.shippedProjectsCount}
- Weaknesses: ${context.readiness.weaknesses.join('; ')}

Choose targetModule strictly from: "discover", "assessment", "roadmap", "learn", "build", "portfolio", "opportunities", "placement".
Keep headline under 12 words, rationale crisp (2 sentences max), and realistic estimatedMinutes (15 to 60).`;

  return callGeminiStructured<NextBestMove>({
    userId,
    serviceName: 'nextBestCareerMove',
    contents: prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        headline: { type: Type.STRING },
        rationale: { type: Type.STRING },
        targetModule: {
          type: Type.STRING,
          enum: [
            'discover',
            'assessment',
            'roadmap',
            'learn',
            'build',
            'portfolio',
            'opportunities',
            'placement',
          ],
        },
        actionLabel: { type: Type.STRING },
        estimatedMinutes: { type: Type.INTEGER },
      },
      required: ['headline', 'rationale', 'targetModule', 'actionLabel', 'estimatedMinutes'],
    },
  });
}
