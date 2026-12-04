import { Type } from '@google/genai';
import { callGeminiStructured } from './client.ts';
import type {
  ATSAnalysis,
  ProjectItem,
  ResumeCertification,
  ResumeExperience,
  SkillNode,
} from '../../src/types/career.ts';

export async function analyzeResumeAndIdentity(
  userId: string,
  input: {
    targetRole: string;
    headline: string;
    summary: string;
    skills: SkillNode[];
    projects: ProjectItem[];
    certifications: ResumeCertification[];
    experience: ResumeExperience[];
    targetJobDescription?: string;
  }
): Promise<{
  atsScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  sectionFeedback: string[];
  improvedSummary: string;
  headlineSuggestion: string;
  linkedinSuggestions: string[];
}> {
  const prompt = `Perform an honest, ATS-oriented resume and LinkedIn profile audit for a student targeting "${input.targetRole}".
CRITICAL RULE: NEVER invent qualifications, jobs, companies, degrees, or certifications that are not explicitly listed below.

Student Resume Data:
- Current Headline: ${input.headline}
- Summary: ${input.summary}
- Recorded Skills: ${input.skills.map((s) => `${s.name} (${s.status})`).join(', ')}
- Projects: ${input.projects.map((p) => `${p.title} [${p.status}] (${p.stack.join(', ')}): ${p.resumeBullets.join(' ')}`).join(' | ')}
- Certifications: ${input.certifications.map((c) => `${c.name} - ${c.issuer} (${c.year})`).join(', ') || 'None listed'}
- Experience: ${input.experience.map((e) => `${e.role} at ${e.organization} (${e.duration})`).join(', ') || 'None listed'}
${input.targetJobDescription ? `- Target JD for keyword comparison: ${input.targetJobDescription}` : ''}

Return:
- atsScore (0-100, reflecting actual keyword coverage, clarity, quantified impact, and completeness)
- matchedKeywords (keywords already present)
- missingKeywords (relevant keywords for ${input.targetRole} currently absent)
- sectionFeedback (3-4 actionable improvements grounded in what is present or missing)
- improvedSummary (a crisp 2-3 sentence summary using ONLY verified skills/projects above)
- headlineSuggestion (concise high-signal LinkedIn headline under 110 chars)
- linkedinSuggestions (3 specific improvements for GitHub/LinkedIn presentation).`;

  return callGeminiStructured<
    Omit<ATSAnalysis, 'analyzedAt'> & {
      headlineSuggestion: string;
      linkedinSuggestions: string[];
    }
  >({
    userId,
    serviceName: 'resumeAnalysisService',
    contents: prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        atsScore: { type: Type.INTEGER },
        matchedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
        missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
        sectionFeedback: { type: Type.ARRAY, items: { type: Type.STRING } },
        improvedSummary: { type: Type.STRING },
        headlineSuggestion: { type: Type.STRING },
        linkedinSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: [
        'atsScore',
        'matchedKeywords',
        'missingKeywords',
        'sectionFeedback',
        'improvedSummary',
        'headlineSuggestion',
        'linkedinSuggestions',
      ],
    },
  });
}
