export type ModuleId =
  | 'dashboard'
  | 'profile'
  | 'discover'
  | 'assessment'
  | 'roadmap'
  | 'learn'
  | 'build'
  | 'portfolio'
  | 'opportunities'
  | 'placement'
  | 'mentor'
  | 'analytics'
  | 'settings';

export type RoadmapHorizon = '30-day' | '60-day' | '90-day';
export type RoadmapStatus = 'active' | 'paused';
export type RoadmapPhase =
  | 'Foundations'
  | 'Core Depth'
  | 'Real-World Proof'
  | 'Selection Ready';

export type TaskType = 'learning' | 'project' | 'assessment' | 'milestone';

export type SkillCategory = 'Core' | 'Applied' | 'Tooling' | 'Communication';
export type SkillStatus = 'mastered' | 'in_progress' | 'queued';
export type SkillPriority = 'High' | 'Medium' | 'Low';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  isDemo: boolean;
}

export interface StudentProfile {
  name: string;
  college: string;
  degree: string;
  branch: string;
  year: string;
  graduationYear: string;
  targetRole: string;
  weeklyHours: number;
  headline: string;
  bio: string;
  github: string;
  linkedin: string;
  portfolioUrl: string;
  interests: string[];
  strengths: string[];
  preferences: string[];
  experienceSummary: string;
  shortTermGoal: string;
  longTermGoal: string;
  avatarUrl: string;
}

export interface DiscoverTrack {
  id: string;
  title: string;
  tagline: string;
  fitReason: string;
  dayInLife: string;
  requiredSkills: string[];
  matchedSkills: string[];
  missingSkills: string[];
  suggestedProjects: string[];
  learningFocus: string[];
  industryDemand: string;
  nextSteps: string[];
  isActive?: boolean;
}

export interface RoadmapPlan {
  id: string;
  title: string;
  targetRole: string;
  horizon: RoadmapHorizon;
  status: RoadmapStatus;
  updatedAt: string;
}

export interface RoadmapTask {
  id: string;
  roadmapId: string;
  phase: RoadmapPhase;
  weekLabel: string;
  dayLabel: string;
  taskType: TaskType;
  title: string;
  outcome: string;
  dueDate: string;
  linkedSkills: string[];
  resources: { title: string; format: string; url?: string }[];
  completed: boolean;
  completedAt: string | null;
}

export interface SkillNode {
  id: string;
  name: string;
  category: SkillCategory;
  status: SkillStatus;
  proficiencyLevel: number | null; // 0-100 grounded in assessments/activity, null if unassessed
  targetLevel: number; // 0-100 required for target role
  priority: SkillPriority;
  hoursEstimate: number;
  whyItMatters: string;
  assessedAt: string | null;
  studyPlan?: SkillStudyPlan;
}

export interface DiagnosticQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SkillStudyPlan {
  objective: string;
  coreConcepts: string[];
  practiceExercise: string;
  resources: { title: string; format: string; duration: string; url?: string }[];
  diagnosticQuiz: DiagnosticQuestion[];
}

export type AssessmentCategory =
  | 'Technical'
  | 'Aptitude'
  | 'Communication'
  | 'Domain';

export interface AssessmentQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  skillTag: string;
}

export interface AssessmentRecord {
  id: string;
  category: AssessmentCategory;
  topic: string;
  score: number;
  maxScore: number;
  percentage: number;
  feedback: string;
  questions: AssessmentQuestion[];
  answers: number[];
  createdAt: string;
}

export interface LearningResourceItem {
  id: string;
  title: string;
  skillName: string;
  level: DifficultyLevel;
  format: 'Course' | 'Documentation' | 'Certification' | 'Video' | 'Practice';
  url: string;
  estimatedHours: number;
  status: 'not_started' | 'in_progress' | 'completed';
  notes: string;
  verifiedSource: boolean;
}

export interface ProjectMilestone {
  id: string;
  label: string;
  done: boolean;
}

export interface ProjectAIReview {
  strengths: string[];
  architectureGaps: string[];
  nextImprovements: string[];
  reviewedAt: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  difficulty: DifficultyLevel;
  summary: string;
  problemStatement: string;
  architectureNotes: string;
  learningObjectives: string[];
  evaluationCriteria: string[];
  stack: string[];
  linkedSkills: string[];
  milestones: ProjectMilestone[];
  status: 'planned' | 'building' | 'shipped';
  imageUrl?: string;
  repoUrl?: string;
  demoUrl?: string;
  resumeBullets: string[];
  aiReview?: ProjectAIReview | null;
}

export interface ResumeCertification {
  id: string;
  name: string;
  issuer: string;
  year: string;
}

export interface ResumeExperience {
  id: string;
  role: string;
  organization: string;
  duration: string;
  highlights: string[];
}

export interface ATSAnalysis {
  atsScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  sectionFeedback: string[];
  improvedSummary: string;
  analyzedAt: string;
}

export interface ResumeData {
  id: string;
  title: string;
  summary: string;
  certifications: ResumeCertification[];
  experience: ResumeExperience[];
  atsAnalysis: ATSAnalysis | null;
  linkedinSuggestions: string[];
  updatedAt: string;
}

export interface OpportunityItem {
  id: string;
  title: string;
  organizer: string;
  type:
    | 'Internship'
    | 'Entry-Level Job'
    | 'Graduate Program'
    | 'Hackathon'
    | 'Competition'
    | 'Scholarship'
    | 'Career Event';
  location: string;
  isRemote: boolean;
  deadline: string;
  fitReason: string;
  recommendedSkills: string[];
  url: string;
  sourceVerified: boolean;
  saved: boolean;
  applied: boolean;
  notes: string;
}

export type ApplicationStage =
  | 'Target'
  | 'Preparing'
  | 'Applied'
  | 'Interviewing'
  | 'Offer';

export interface JobApplication {
  id: string;
  role: string;
  company: string;
  type: 'Internship' | 'Full-Time' | 'Graduate';
  location: string;
  isRemote: boolean;
  compensation: string;
  stage: ApplicationStage;
  deadline: string;
  requiredSkills: string[];
  jdSummary: string;
  applicationUrl: string;
}

export interface MockInterviewRecord {
  id: string;
  jobId: string | null;
  interviewType: 'Technical' | 'HR' | 'Profile-Based';
  topic: string;
  question: string;
  candidateAnswer: string;
  score: number | null;
  evaluation: {
    clarityFeedback: string;
    technicalDepthFeedback: string;
    revisedSampleAnswer: string;
    nextFollowUpQuestion: string;
  } | null;
  createdAt: string;
}

export interface ReadinessDimension {
  key:
    | 'technicalSkills'
    | 'practicalProjects'
    | 'resumeQuality'
    | 'communication'
    | 'aptitude'
    | 'interviewPrep'
    | 'professionalIdentity';
  label: string;
  score: number | null;
  assessed: boolean;
  statusLabel: string;
  evidence: string;
}

export interface ReadinessReport {
  overallScore: number;
  assessedDimensionsCount: number;
  totalDimensionsCount: number;
  dimensions: ReadinessDimension[];
  strengths: string[];
  weaknesses: string[];
  recommendedActions: string[];
}

export interface AchievementBadge {
  id: string;
  badgeKey: string;
  title: string;
  description: string;
  unlockedAt: string;
}

export interface ActivityLogItem {
  id: string;
  module: string;
  action: string;
  detail: string;
  xpEarned: number;
  createdAt: string;
}

export interface ScoreHistoryPoint {
  id: string;
  overallScore: number;
  recordedAt: string;
}

export interface NextBestMove {
  headline: string;
  rationale: string;
  targetModule: ModuleId;
  actionLabel: string;
  estimatedMinutes: number;
}

export interface AgentAction {
  id: string;
  type:
    | 'SET_TARGET_ROLE'
    | 'ADD_ROADMAP_TASK'
    | 'ADD_SKILL'
    | 'ADD_PROJECT'
    | 'SAVE_OPPORTUNITY'
    | 'UPDATE_HEADLINE'
    | 'ADD_JOB_TARGET';
  label: string;
  summary: string;
  payload: Record<string, unknown>;
  applied?: boolean;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'agent';
  content: string;
  timestamp: string;
  actions?: AgentAction[];
}

export interface AIUsageSummary {
  totalCalls: number;
  totalTokens: number;
  avgLatencyMs: number;
  recentLogs: {
    id: string;
    serviceName: string;
    model: string;
    totalTokens: number;
    latencyMs: number;
    success: boolean;
    createdAt: string;
  }[];
}

export interface CareerOSWorkspace {
  user: AuthUser;
  profile: StudentProfile;
  discoverTracks: DiscoverTrack[];
  roadmapPlan: RoadmapPlan;
  roadmapTasks: RoadmapTask[];
  skills: SkillNode[];
  assessments: AssessmentRecord[];
  learningResources: LearningResourceItem[];
  projects: ProjectItem[];
  resume: ResumeData;
  opportunities: OpportunityItem[];
  jobs: JobApplication[];
  mockInterviews: MockInterviewRecord[];
  readiness: ReadinessReport;
  achievements: AchievementBadge[];
  activities: ActivityLogItem[];
  scoreHistory: ScoreHistoryPoint[];
  streakDays: number;
  totalXp: number;
  weeklyTasksCompleted: number;
  weeklyGoalTarget: number;
  aiUsage: AIUsageSummary;
}
