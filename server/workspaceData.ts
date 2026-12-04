import { db, safeJsonParse } from './db.ts';
import { computeCareerReadiness } from './scoring.ts';
import type {
  AIUsageSummary,
  AchievementBadge,
  ActivityLogItem,
  AgentAction,
  AgentMessage,
  AssessmentRecord,
  AuthUser,
  CareerOSWorkspace,
  DiscoverTrack,
  JobApplication,
  LearningResourceItem,
  MockInterviewRecord,
  OpportunityItem,
  ProjectItem,
  ResumeData,
  RoadmapPlan,
  RoadmapTask,
  ScoreHistoryPoint,
  SkillNode,
  StudentProfile,
} from '../src/types/career.ts';

export function loadUserWorkspace(user: AuthUser): CareerOSWorkspace {
  const profileRow = db
    .prepare(`SELECT * FROM student_profiles WHERE user_id = ?`)
    .get(user.id) as Record<string, unknown> | undefined;

  const profile: StudentProfile = profileRow
    ? {
        name: String(profileRow.name || user.name),
        college: String(profileRow.college || ''),
        degree: String(profileRow.degree || 'B.Tech'),
        branch: String(profileRow.branch || ''),
        year: String(profileRow.year || '3rd Year'),
        graduationYear: String(profileRow.graduation_year || '2027'),
        targetRole: String(profileRow.target_role || 'Software Engineer'),
        weeklyHours: Number(profileRow.weekly_hours || 12),
        headline: String(profileRow.headline || ''),
        bio: String(profileRow.bio || ''),
        github: String(profileRow.github || ''),
        linkedin: String(profileRow.linkedin || ''),
        portfolioUrl: String(profileRow.portfolio_url || ''),
        interests: safeJsonParse<string[]>(profileRow.interests_json as string, []),
        strengths: safeJsonParse<string[]>(profileRow.strengths_json as string, []),
        preferences: safeJsonParse<string[]>(profileRow.preferences_json as string, []),
        experienceSummary: String(profileRow.experience_summary || ''),
        shortTermGoal: String(profileRow.short_term_goal || ''),
        longTermGoal: String(profileRow.long_term_goal || ''),
        avatarUrl:
          String(profileRow.avatar_url || '') ||
          '/src/assets/images/avatar_student_engineer_1796364472844.jpg',
      }
    : {
        name: user.name,
        college: '',
        degree: 'B.Tech',
        branch: 'Computer Science',
        year: '3rd Year',
        graduationYear: '2027',
        targetRole: 'Software Engineer',
        weeklyHours: 12,
        headline: '',
        bio: '',
        github: '',
        linkedin: '',
        portfolioUrl: '',
        interests: [],
        strengths: [],
        preferences: [],
        experienceSummary: '',
        shortTermGoal: '',
        longTermGoal: '',
        avatarUrl: '/src/assets/images/avatar_student_engineer_1796364472844.jpg',
      };

  const recRows = db
    .prepare(`SELECT * FROM career_recommendations WHERE user_id = ? ORDER BY created_at DESC`)
    .all(user.id) as Record<string, unknown>[];

  const discoverTracks: DiscoverTrack[] = recRows.map((r) => ({
    ...safeJsonParse<DiscoverTrack>(r.track_json as string, {} as DiscoverTrack),
    isActive: Boolean(r.is_active),
  }));

  const roadmapRow = db
    .prepare(`SELECT * FROM roadmaps WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1`)
    .get(user.id) as Record<string, unknown> | undefined;

  const roadmapPlan: RoadmapPlan = roadmapRow
    ? {
        id: String(roadmapRow.id),
        title: String(roadmapRow.title),
        targetRole: String(roadmapRow.target_role),
        horizon: (roadmapRow.horizon as RoadmapPlan['horizon']) || '90-day',
        status: (roadmapRow.status as RoadmapPlan['status']) || 'active',
        updatedAt: String(roadmapRow.updated_at),
      }
    : {
        id: `rmp-${user.id}-default`,
        title: 'Personalized Career Roadmap',
        targetRole: profile.targetRole,
        horizon: '90-day',
        status: 'active',
        updatedAt: new Date().toISOString(),
      };

  const taskRows = db
    .prepare(
      `SELECT * FROM roadmap_tasks WHERE user_id = ? AND roadmap_id = ? ORDER BY sort_order ASC`
    )
    .all(user.id, roadmapPlan.id) as Record<string, unknown>[];

  const roadmapTasks: RoadmapTask[] = taskRows.map((t) => ({
    id: String(t.id),
    roadmapId: String(t.roadmap_id),
    phase: t.phase as RoadmapTask['phase'],
    weekLabel: String(t.week_label),
    dayLabel: String(t.day_label),
    taskType: t.task_type as RoadmapTask['taskType'],
    title: String(t.title),
    outcome: String(t.outcome),
    dueDate: String(t.due_date),
    linkedSkills: safeJsonParse<string[]>(t.linked_skills_json as string, []),
    resources: safeJsonParse<RoadmapTask['resources']>(t.resources_json as string, []),
    completed: Boolean(t.completed),
    completedAt: t.completed_at ? String(t.completed_at) : null,
  }));

  const skillRows = db
    .prepare(`SELECT * FROM skills WHERE user_id = ?`)
    .all(user.id) as Record<string, unknown>[];

  const skills: SkillNode[] = skillRows.map((s) => ({
    id: String(s.id),
    name: String(s.name),
    category: s.category as SkillNode['category'],
    status: s.status as SkillNode['status'],
    proficiencyLevel:
      typeof s.proficiency_level === 'number' ? s.proficiency_level : null,
    targetLevel: Number(s.target_level || 80),
    priority: (s.priority as SkillNode['priority']) || 'Medium',
    hoursEstimate: Number(s.hours_estimate || 12),
    whyItMatters: String(s.why_it_matters || ''),
    assessedAt: s.assessed_at ? String(s.assessed_at) : null,
    studyPlan: safeJsonParse(s.study_plan_json as string, undefined),
  }));

  const assessRows = db
    .prepare(`SELECT * FROM assessments WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`)
    .all(user.id) as Record<string, unknown>[];

  const assessments: AssessmentRecord[] = assessRows.map((a) => ({
    id: String(a.id),
    category: a.category as AssessmentRecord['category'],
    topic: String(a.topic),
    score: Number(a.score),
    maxScore: Number(a.max_score),
    percentage: Number(a.percentage),
    feedback: String(a.feedback),
    questions: safeJsonParse(a.questions_json as string, []),
    answers: safeJsonParse(a.answers_json as string, []),
    createdAt: String(a.created_at),
  }));

  const resRows = db
    .prepare(`SELECT * FROM learning_progress WHERE user_id = ? ORDER BY updated_at DESC`)
    .all(user.id) as Record<string, unknown>[];

  const learningResources: LearningResourceItem[] = resRows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    skillName: String(r.skill_name),
    level: r.level as LearningResourceItem['level'],
    format: r.format as LearningResourceItem['format'],
    url: String(r.url),
    estimatedHours: Number(r.estimated_hours || 4),
    status: r.status as LearningResourceItem['status'],
    notes: String(r.notes || ''),
    verifiedSource: Boolean(r.verified_source),
  }));

  const projRows = db
    .prepare(`SELECT * FROM projects WHERE user_id = ? ORDER BY created_at DESC`)
    .all(user.id) as Record<string, unknown>[];

  const projects: ProjectItem[] = projRows.map((p) => ({
    id: String(p.id),
    title: String(p.title),
    difficulty: (p.difficulty as ProjectItem['difficulty']) || 'Intermediate',
    summary: String(p.summary),
    problemStatement: String(p.problem_statement),
    architectureNotes: String(p.architecture_notes),
    learningObjectives: safeJsonParse(p.learning_objectives_json as string, []),
    evaluationCriteria: safeJsonParse(p.evaluation_criteria_json as string, []),
    stack: safeJsonParse(p.stack_json as string, []),
    linkedSkills: safeJsonParse(p.linked_skills_json as string, []),
    milestones: safeJsonParse(p.milestones_json as string, []),
    status: (p.status as ProjectItem['status']) || 'planned',
    imageUrl: p.image_url ? String(p.image_url) : undefined,
    repoUrl: p.repo_url ? String(p.repo_url) : '',
    demoUrl: p.demo_url ? String(p.demo_url) : '',
    resumeBullets: safeJsonParse(p.resume_bullets_json as string, []),
    aiReview: safeJsonParse(p.ai_review_json as string, null),
  }));

  const resumeRow = db
    .prepare(`SELECT * FROM resumes WHERE user_id = ?`)
    .get(user.id) as Record<string, unknown> | undefined;

  const resume: ResumeData = resumeRow
    ? {
        id: String(resumeRow.id),
        title: String(resumeRow.title),
        summary: String(resumeRow.summary),
        certifications: safeJsonParse(resumeRow.certifications_json as string, []),
        experience: safeJsonParse(resumeRow.experience_json as string, []),
        atsAnalysis: safeJsonParse(resumeRow.ats_analysis_json as string, null),
        linkedinSuggestions: safeJsonParse(
          resumeRow.linkedin_suggestions_json as string,
          []
        ),
        updatedAt: String(resumeRow.updated_at),
      }
    : {
        id: `res-${user.id}`,
        title: `${profile.name} — Resume`,
        summary: profile.bio,
        certifications: [],
        experience: [],
        atsAnalysis: null,
        linkedinSuggestions: [],
        updatedAt: new Date().toISOString(),
      };

  const oppRows = db
    .prepare(`SELECT * FROM opportunities WHERE user_id = ? ORDER BY created_at DESC`)
    .all(user.id) as Record<string, unknown>[];

  const opportunities: OpportunityItem[] = oppRows.map((o) => ({
    id: String(o.id),
    title: String(o.title),
    organizer: String(o.organizer),
    type: o.type as OpportunityItem['type'],
    location: String(o.location),
    isRemote: Boolean(o.is_remote),
    deadline: String(o.deadline),
    fitReason: String(o.fit_reason),
    recommendedSkills: safeJsonParse(o.recommended_skills_json as string, []),
    url: String(o.url),
    sourceVerified: Boolean(o.source_verified),
    saved: Boolean(o.saved),
    applied: Boolean(o.applied),
    notes: String(o.notes || ''),
  }));

  const appRows = db
    .prepare(`SELECT * FROM applications WHERE user_id = ? ORDER BY created_at DESC`)
    .all(user.id) as Record<string, unknown>[];

  const jobs: JobApplication[] = appRows.map((j) => ({
    id: String(j.id),
    role: String(j.role),
    company: String(j.company),
    type: (j.type as JobApplication['type']) || 'Internship',
    location: String(j.location),
    isRemote: Boolean(j.is_remote),
    compensation: String(j.compensation),
    stage: (j.stage as JobApplication['stage']) || 'Target',
    deadline: String(j.deadline || ''),
    requiredSkills: safeJsonParse(j.required_skills_json as string, []),
    jdSummary: String(j.jd_summary),
    applicationUrl: String(j.application_url || ''),
  }));

  const mockRows = db
    .prepare(`SELECT * FROM mock_interviews WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`)
    .all(user.id) as Record<string, unknown>[];

  const mockInterviews: MockInterviewRecord[] = mockRows.map((m) => ({
    id: String(m.id),
    jobId: m.job_id ? String(m.job_id) : null,
    interviewType: m.interview_type as MockInterviewRecord['interviewType'],
    topic: String(m.topic),
    question: String(m.question),
    candidateAnswer: String(m.candidate_answer || ''),
    score: typeof m.score === 'number' ? m.score : null,
    evaluation: safeJsonParse(m.evaluation_json as string, null),
    createdAt: String(m.created_at),
  }));

  const achRows = db
    .prepare(`SELECT * FROM achievements WHERE user_id = ? ORDER BY unlocked_at DESC`)
    .all(user.id) as Record<string, unknown>[];

  const achievements: AchievementBadge[] = achRows.map((a) => ({
    id: String(a.id),
    badgeKey: String(a.badge_key),
    title: String(a.title),
    description: String(a.description),
    unlockedAt: String(a.unlocked_at),
  }));

  const actRows = db
    .prepare(`SELECT * FROM activity_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 25`)
    .all(user.id) as Record<string, unknown>[];

  const activities: ActivityLogItem[] = actRows.map((a) => ({
    id: String(a.id),
    module: String(a.module),
    action: String(a.action),
    detail: String(a.detail),
    xpEarned: Number(a.xp_earned || 0),
    createdAt: String(a.created_at),
  }));

  const totalXpRow = db
    .prepare(`SELECT COALESCE(SUM(xp_earned), 0) as total FROM activity_logs WHERE user_id = ?`)
    .get(user.id) as { total: number };

  // Compute unique active days in last 14 days for grounded streak count
  const dayRows = db
    .prepare(
      `SELECT DISTINCT substr(created_at, 1, 10) as d
       FROM activity_logs WHERE user_id = ? ORDER BY d DESC LIMIT 30`
    )
    .all(user.id) as { d: string }[];
  const streakDays = Math.max(1, dayRows.length);

  const weeklyTasksCompleted = roadmapTasks.filter((t) => t.completed).length;

  const historyRows = db
    .prepare(`SELECT * FROM score_history WHERE user_id = ? ORDER BY recorded_at ASC LIMIT 20`)
    .all(user.id) as Record<string, unknown>[];

  const scoreHistory: ScoreHistoryPoint[] = historyRows.map((h) => ({
    id: String(h.id),
    overallScore: Number(h.overall_score),
    recordedAt: String(h.recorded_at),
  }));

  const usageAgg = db
    .prepare(
      `SELECT COUNT(*) as calls, COALESCE(SUM(total_tokens), 0) as tokens, COALESCE(AVG(latency_ms), 0) as avgMs
       FROM ai_usage_logs WHERE user_id = ?`
    )
    .get(user.id) as { calls: number; tokens: number; avgMs: number };

  const recentUsage = db
    .prepare(`SELECT * FROM ai_usage_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 12`)
    .all(user.id) as Record<string, unknown>[];

  const aiUsage: AIUsageSummary = {
    totalCalls: Number(usageAgg.calls || 0),
    totalTokens: Number(usageAgg.tokens || 0),
    avgLatencyMs: Math.round(Number(usageAgg.avgMs || 0)),
    recentLogs: recentUsage.map((u) => ({
      id: String(u.id),
      serviceName: String(u.service_name),
      model: String(u.model),
      totalTokens: Number(u.total_tokens || 0),
      latencyMs: Number(u.latency_ms || 0),
      success: Boolean(u.success),
      createdAt: String(u.created_at),
    })),
  };

  return {
    user,
    profile,
    discoverTracks,
    roadmapPlan,
    roadmapTasks,
    skills,
    assessments,
    learningResources,
    projects,
    resume,
    opportunities,
    jobs,
    mockInterviews,
    readiness: computeCareerReadiness(user.id),
    achievements,
    activities,
    scoreHistory,
    streakDays,
    totalXp: Number(totalXpRow.total || 0),
    weeklyTasksCompleted,
    weeklyGoalTarget: Number(profileRow?.weekly_goal_target || 5),
    aiUsage,
  };
}

export function loadMentorMessages(userId: string): AgentMessage[] {
  const rows = db
    .prepare(`SELECT * FROM mentor_messages WHERE user_id = ? ORDER BY created_at ASC LIMIT 50`)
    .all(userId) as Record<string, unknown>[];

  return rows.map((r) => ({
    id: String(r.id),
    role: r.role === 'user' ? 'user' : 'agent',
    content: String(r.content),
    timestamp: new Date(String(r.created_at)).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    }),
    actions: safeJsonParse<AgentAction[]>(r.actions_json as string, []),
  }));
}
