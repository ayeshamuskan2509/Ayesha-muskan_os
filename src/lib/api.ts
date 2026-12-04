import type {
  AgentMessage,
  ApplicationStage,
  AssessmentCategory,
  AssessmentQuestion,
  AuthUser,
  CareerOSWorkspace,
  DifficultyLevel,
  ModuleId,
  NextBestMove,
  OpportunityItem,
  ProjectItem,
  ResumeData,
  RoadmapHorizon,
  RoadmapStatus,
  SkillCategory,
  SkillPriority,
  SkillStatus,
  StudentProfile,
} from '../types/career';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers as Record<string, string> | undefined),
  };

  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }

  const controller = new AbortController();
  const timeoutMs = url.includes('/api/ai/') ? 90_000 : 30_000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      signal: options.signal ?? controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Request timed out. Please try again.', 408);
    }
    throw new ApiError(
      'Unable to reach the CareerOS server. Check your connection and try again.',
      0
    );
  } finally {
    clearTimeout(timer);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const fallback =
      response.status === 401
        ? 'Your session has expired. Please sign in again.'
        : `Request failed (${response.status})`;
    throw new ApiError(data.error || fallback, response.status);
  }
  return data as T;
}

export interface AuthSessionResponse {
  token: string;
  user: AuthUser;
  workspace: CareerOSWorkspace;
  mentorMessages: AgentMessage[];
}

export async function apiRegister(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiLogin(payload: {
  email: string;
  password: string;
}): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiDemoLogin(name?: string): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>('/api/auth/demo', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}

export async function apiLogout(): Promise<void> {
  await requestJson('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
  setAuthToken(null);
}

export async function apiChangePassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  await requestJson('/api/auth/password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiHealth(): Promise<{
  ok: boolean;
  geminiConfigured: boolean;
  database: string;
}> {
  return requestJson('/api/health');
}

export async function apiExportWorkspace(): Promise<Record<string, unknown>> {
  return requestJson('/api/workspace/export');
}

export async function apiResetWorkspace(): Promise<{
  workspace: CareerOSWorkspace;
  mentorMessages: AgentMessage[];
}> {
  return requestJson('/api/workspace/reset', { method: 'POST' });
}

export async function apiUpdateProfile(
  patch: Partial<StudentProfile> & { weeklyGoalTarget?: number }
): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson('/api/profile', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function apiRunDiscoverAI(payload: {
  degree?: string;
  branch?: string;
  year?: string;
  existingSkills?: string[];
  interests?: string[];
  strengths?: string[];
  preferences?: string[];
  experienceSummary?: string;
  shortTermGoal?: string;
  longTermGoal?: string;
  clarityQuestion: string;
}): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson('/api/ai/discover', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiSelectDiscoverTrack(
  trackId: string
): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson('/api/discover/select', {
    method: 'POST',
    body: JSON.stringify({ trackId }),
  });
}

export async function apiNextBestMove(): Promise<{ nextMove: NextBestMove }> {
  return requestJson('/api/ai/next-move', { method: 'POST' });
}

export async function apiAddSkill(payload: {
  name: string;
  category: SkillCategory;
  priority: SkillPriority;
  hoursEstimate: number;
  targetLevel: number;
  whyItMatters: string;
}): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson('/api/skills', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiUpdateSkill(
  skillId: string,
  patch: { status?: SkillStatus; priority?: SkillPriority; targetLevel?: number }
): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson(`/api/skills/${skillId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function apiGenerateAssessment(payload: {
  category: AssessmentCategory;
  topic: string;
  questionCount?: number;
}): Promise<{ questions: AssessmentQuestion[] }> {
  return requestJson('/api/ai/assessment/generate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiSubmitAssessment(payload: {
  category: AssessmentCategory;
  topic: string;
  questions: AssessmentQuestion[];
  answers: number[];
}): Promise<{
  assessmentId: string;
  score: number;
  maxScore: number;
  percentage: number;
  feedback: string;
  workspace: CareerOSWorkspace;
}> {
  return requestJson('/api/assessments/submit', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiGenerateSkillSprint(
  skillId: string
): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson('/api/ai/skill-sprint', {
    method: 'POST',
    body: JSON.stringify({ skillId }),
  });
}

export async function apiGenerateRoadmap(
  horizon: RoadmapHorizon
): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson('/api/ai/roadmap/generate', {
    method: 'POST',
    body: JSON.stringify({ horizon }),
  });
}

export async function apiSetRoadmapStatus(
  status: RoadmapStatus
): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson('/api/roadmap/status', {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function apiAddRoadmapTask(payload: {
  phase: string;
  weekLabel: string;
  dayLabel: string;
  taskType: string;
  title: string;
  outcome: string;
  dueDate: string;
  linkedSkills?: string[];
}): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson('/api/roadmap/tasks', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiUpdateRoadmapTask(
  taskId: string,
  patch: { completed?: boolean; dueDate?: string }
): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson(`/api/roadmap/tasks/${taskId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function apiAskRoadmapTask(
  taskId: string,
  question: string
): Promise<{ guidance: { answer: string; microSteps: string[] } }> {
  return requestJson('/api/ai/roadmap/ask-task', {
    method: 'POST',
    body: JSON.stringify({ taskId, question }),
  });
}

export async function apiSearchLearningResources(payload: {
  skillName: string;
  level: DifficultyLevel;
}): Promise<{ guidance: string; verifiedLinks: { title: string; uri: string }[] }> {
  return requestJson('/api/ai/learning/search', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiAddLearningResource(payload: {
  title: string;
  skillName: string;
  level: DifficultyLevel;
  format: string;
  url: string;
  estimatedHours: number;
}): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson('/api/learning', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiUpdateLearningResource(
  id: string,
  patch: { status?: 'not_started' | 'in_progress' | 'completed'; notes?: string }
): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson(`/api/learning/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function apiGenerateProject(payload: {
  difficulty: DifficultyLevel;
  focusDomain: string;
}): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson('/api/ai/projects/generate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiAddManualProject(payload: {
  title: string;
  difficulty: DifficultyLevel;
  summary: string;
  problemStatement: string;
  architectureNotes: string;
  stack: string[];
  repoUrl?: string;
}): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson('/api/projects', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiUpdateProject(
  id: string,
  patch: Partial<Pick<ProjectItem, 'status' | 'milestones' | 'repoUrl' | 'demoUrl' | 'architectureNotes'>>
): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson(`/api/projects/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function apiReviewProject(
  id: string
): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson(`/api/ai/projects/${id}/review`, { method: 'POST' });
}

export async function apiSaveResume(
  resume: Pick<ResumeData, 'title' | 'summary' | 'certifications' | 'experience'>
): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson('/api/resume', {
    method: 'PUT',
    body: JSON.stringify(resume),
  });
}

export async function apiAnalyzeResume(
  targetJobDescription?: string
): Promise<{ headlineSuggestion: string; workspace: CareerOSWorkspace }> {
  return requestJson('/api/ai/resume/analyze', {
    method: 'POST',
    body: JSON.stringify({ targetJobDescription }),
  });
}

export async function apiSearchOpportunities(payload: {
  category: string;
  location: string;
}): Promise<{ summary: string; verifiedListings: { title: string; uri: string }[] }> {
  return requestJson('/api/ai/opportunities/search', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiAddOpportunity(payload: {
  title: string;
  organizer: string;
  type: OpportunityItem['type'];
  location: string;
  isRemote: boolean;
  deadline: string;
  fitReason: string;
  recommendedSkills: string[];
  url: string;
}): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson('/api/opportunities', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiUpdateOpportunity(
  id: string,
  patch: { saved?: boolean; applied?: boolean }
): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson(`/api/opportunities/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function apiAddJobApplication(payload: {
  role: string;
  company: string;
  type: 'Internship' | 'Full-Time' | 'Graduate';
  location: string;
  isRemote: boolean;
  compensation: string;
  deadline: string;
  requiredSkills: string[];
  jdSummary: string;
  applicationUrl: string;
}): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson('/api/jobs', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiUpdateJobStage(
  id: string,
  stage: ApplicationStage
): Promise<{ workspace: CareerOSWorkspace }> {
  return requestJson(`/api/jobs/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ stage }),
  });
}

export async function apiGeneratePlacementQuestion(payload: {
  track: 'Technical' | 'HR' | 'Profile-Based';
  topic: string;
}): Promise<{
  question: string;
  focusArea: string;
  keyRubricPoints: string[];
}> {
  return requestJson('/api/ai/placement/question', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiEvaluatePlacementAnswer(payload: {
  interviewType: 'Technical' | 'HR' | 'Profile-Based';
  topic: string;
  question: string;
  candidateAnswer: string;
  jobId?: string | null;
}): Promise<{
  evaluation: {
    score: number;
    clarityFeedback: string;
    technicalDepthFeedback: string;
    revisedSampleAnswer: string;
    nextFollowUpQuestion: string;
  };
  workspace: CareerOSWorkspace;
}> {
  return requestJson('/api/ai/placement/evaluate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiMentorChat(payload: {
  message: string;
  activeModule: ModuleId;
}): Promise<{ mentorMessages: AgentMessage[] }> {
  return requestJson('/api/ai/mentor/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiApplyMentorAction(payload: {
  messageId: string;
  actionId: string;
}): Promise<{
  workspace: CareerOSWorkspace;
  mentorMessages: AgentMessage[];
}> {
  return requestJson('/api/mentor/apply-action', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
