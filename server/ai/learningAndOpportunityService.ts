import { callGeminiSearchGrounded } from './client.ts';

export async function searchVerifiedLearningResources(
  userId: string,
  input: {
    skillName: string;
    level: string;
    targetRole: string;
  }
): Promise<{
  guidance: string;
  verifiedLinks: { title: string; uri: string }[];
}> {
  const prompt = `Find official documentation, free high-quality courses, certifications, or structured practice platforms for learning "${input.skillName}" at the ${input.level} level for someone aiming to become a "${input.targetRole}".
Provide a concise 3-bullet study sequence referencing only real, official platforms found via search.`;

  const result = await callGeminiSearchGrounded({
    userId,
    serviceName: 'learningHubSearch',
    contents: prompt,
  });

  return {
    guidance: result.text,
    verifiedLinks: result.groundingSources.slice(0, 6),
  };
}

export async function searchVerifiedOpportunities(
  userId: string,
  input: {
    category: string;
    location: string;
    targetRole: string;
    skills: string[];
  }
): Promise<{
  summary: string;
  verifiedListings: { title: string; uri: string }[];
}> {
  const prompt = `Search for real, currently active or official recurring ${input.category} opportunities (hackathons, fellowships, open-source programs, internships, or developer events) relevant to "${input.targetRole}" (${input.skills.slice(0, 4).join(', ')}) in ${input.location || 'India / Remote'}.
Do NOT invent companies, salaries, or deadlines. Summarize only verified programs returned by search.`;

  const result = await callGeminiSearchGrounded({
    userId,
    serviceName: 'opportunitySearchService',
    contents: prompt,
  });

  return {
    summary: result.text,
    verifiedListings: result.groundingSources.slice(0, 8),
  };
}
