import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

import { db, logActivity, safeJsonParse } from './server/db.ts';
import {
  createSession,
  deleteSessionToken,
  hashPassword,
  verifyPassword,
} from './server/auth.ts';
import {
  type AuthenticatedRequest,
  createRateLimiter,
  requireAuth,
  sanitizeText,
  validateSafeUrl,
} from './server/middleware.ts';
import { recordReadinessSnapshot } from './server/scoring.ts';
import { seedStudentWorkspace } from './server/seedUser.ts';
import { loadMentorMessages, loadUserWorkspace } from './server/workspaceData.ts';

import {
  generateCareerRecommendations,
  generateNextBestCareerMove,
} from './server/ai/careerRecommendationService.ts';
import {
  generateAssessmentQuestions,
  generateSkillStudySprint,
} from './server/ai/skillAssessmentService.ts';
import {
  askRoadmapTaskMentor,
  generateAdaptiveRoadmap,
} from './server/ai/roadmapGenerationService.ts';
import {
  generateProjectBlueprint,
  reviewStudentProject,
} from './server/ai/projectRecommendationService.ts';
import { analyzeResumeAndIdentity } from './server/ai/resumeAnalysisService.ts';
import {
  evaluateMockInterviewAnswer,
  generatePlacementDrillQuestion,
} from './server/ai/mockInterviewService.ts';
import {
  searchVerifiedLearningResources,
  searchVerifiedOpportunities,
} from './server/ai/learningAndOpportunityService.ts';
import { runCareerMentorTurn } from './server/ai/careerMentorService.ts';
import type { AssessmentCategory, DifficultyLevel, RoadmapHorizon } from './src/types/career.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

function resolveDistDir(): string | null {
  const candidates = [
    path.resolve(__dirname, 'dist'),
    path.resolve(process.cwd(), 'dist'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'index.html'))) {
      return dir;
    }
  }
  return null;
}

function isProductionRuntime(): boolean {
  const isDevLifecycle =
    process.env.npm_lifecycle_event === 'dev' ||
    process.execArgv.some((arg) => arg.includes('tsx'));
  return (
    process.env.NODE_ENV === 'production' ||
    Boolean(process.env.RENDER) ||
    process.env.npm_lifecycle_event === 'start' ||
    (!isDevLifecycle && process.env.NODE_ENV !== 'development')
  );
}

function renderSafeErrorPage(statusCode: number, title: string, detail: string): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${statusCode} — Ayesha Muskan OS</title>
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <style>
      body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #070b14; color: #f8fafc; display: flex; min-height: 100vh; align-items: center; justify-content: center; padding: 24px; }
      .card { max-width: 480px; width: 100%; background: #0f172a; border: 1px solid #1e293b; border-radius: 16px; padding: 32px; box-sizing: border-box; }
      .code { font-family: ui-monospace, monospace; font-size: 13px; color: #818cf8; margin-bottom: 8px; }
      h1 { margin: 0 0 12px; font-size: 22px; font-weight: 600; }
      p { margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #94a3b8; }
      a { display: inline-block; background: #4338ca; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 500; padding: 10px 18px; border-radius: 8px; }
      a:hover { background: #3730a3; }
    </style>
  </head>
  <body>
    <main class="card">
      <div class="code">HTTP ${statusCode}</div>
      <h1>${title}</h1>
      <p>${detail}</p>
      <a href="/">Return to Ayesha Muskan OS</a>
    </main>
  </body>
</html>`;
}

const generalLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 240,
  label: 'CareerOS API',
});
const aiLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 40,
  label: 'CareerOS AI Services',
});
const authLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 30,
  label: 'Authentication',
});

function handleRouteError(res: express.Response, error: unknown, context: string) {
  const safeMsg = error instanceof Error ? error.message : 'Unexpected server error occurred.';
  console.error(`[CareerOS API Failure] route=${context} message=${safeMsg}`);
  const isConfigIssue = safeMsg.includes('GEMINI_API_KEY');
  const status = isConfigIssue ? 503 : 500;
  return res.status(status).json({
    error: isConfigIssue
      ? 'AI features are currently unavailable because GEMINI_API_KEY is not configured. Core workspace tracking remains available.'
      : safeMsg,
  });
}

// Health & configuration status (never exposes secrets)
app.get('/api/health', (_req, res) => {
  const distDir = resolveDistDir();
  const distBuilt = Boolean(distDir);
  let dbConnected = false;
  try {
    db.prepare('SELECT 1').get();
    dbConnected = true;
  } catch {
    dbConnected = false;
  }

  res.status(dbConnected ? 200 : 503).json({
    ok: dbConnected,
    service: 'Ayesha Muskan OS (CareerOS)',
    environment: isProductionRuntime() ? 'production' : 'development',
    uptimeSeconds: Math.floor(process.uptime()),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    database: 'sqlite',
    databaseConnected: dbConnected,
    frontendBuilt: distBuilt,
    timestamp: new Date().toISOString(),
  });
});

// ---------------- AUTHENTICATION ----------------

app.post('/api/auth/register', authLimiter, (req, res) => {
  try {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const name = sanitizeText(req.body?.name, 100);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (!name || name.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ error: 'Password must be at least 8 characters long.' });
    }

    const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const userId = `usr-${crypto.randomUUID()}`;
    const passwordHash = hashPassword(password);
    db.prepare(
      `INSERT INTO users (id, email, name, password_hash, is_demo, created_at)
       VALUES (?, ?, ?, ?, 0, ?)`
    ).run(userId, email, name, passwordHash, new Date().toISOString());

    seedStudentWorkspace(userId, name);
    const token = createSession(userId);
    const user = { id: userId, email, name, isDemo: false };

    return res.status(201).json({
      token,
      user,
      workspace: loadUserWorkspace(user),
      mentorMessages: loadMentorMessages(userId),
    });
  } catch (error) {
    return handleRouteError(res, error, 'auth-register');
  }
});

app.post('/api/auth/login', authLimiter, (req, res) => {
  try {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const row = db
      .prepare(`SELECT id, email, name, password_hash, is_demo FROM users WHERE email = ?`)
      .get(email) as
      | { id: string; email: string; name: string; password_hash: string; is_demo: number }
      | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = createSession(row.id);
    const user = {
      id: row.id,
      email: row.email,
      name: row.name,
      isDemo: Boolean(row.is_demo),
    };

    return res.json({
      token,
      user,
      workspace: loadUserWorkspace(user),
      mentorMessages: loadMentorMessages(row.id),
    });
  } catch (error) {
    return handleRouteError(res, error, 'auth-login');
  }
});

app.post('/api/auth/demo', authLimiter, (req, res) => {
  try {
    const requestedName = sanitizeText(req.body?.name, 80) || 'Aisha Begum';
    const userId = `usr-demo-${crypto.randomUUID().slice(0, 12)}`;
    const email = `${userId}@demo.careeros.local`;
    const randomPass = crypto.randomBytes(24).toString('hex');

    db.prepare(
      `INSERT INTO users (id, email, name, password_hash, is_demo, created_at)
       VALUES (?, ?, ?, ?, 1, ?)`
    ).run(userId, email, requestedName, hashPassword(randomPass), new Date().toISOString());

    seedStudentWorkspace(userId, requestedName);
    const token = createSession(userId);
    const user = { id: userId, email, name: requestedName, isDemo: true };

    return res.status(201).json({
      token,
      user,
      workspace: loadUserWorkspace(user),
      mentorMessages: loadMentorMessages(userId),
    });
  } catch (error) {
    return handleRouteError(res, error, 'auth-demo');
  }
});

app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
  const token = req.headers.authorization?.slice('Bearer '.length).trim();
  if (token) deleteSessionToken(token);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = {
    id: req.userId!,
    email: req.userEmail!,
    name: req.userName!,
    isDemo: Boolean(req.isDemo),
  };
  res.json({
    user,
    workspace: loadUserWorkspace(user),
    mentorMessages: loadMentorMessages(user.id),
  });
});

app.post('/api/auth/password', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (newPassword.length < 8) {
      return res
        .status(400)
        .json({ error: 'New password must be at least 8 characters long.' });
    }

    const row = db
      .prepare(`SELECT password_hash, is_demo FROM users WHERE id = ?`)
      .get(req.userId!) as { password_hash: string; is_demo: number } | undefined;

    if (!row) return res.status(404).json({ error: 'User not found.' });
    if (!row.is_demo && !verifyPassword(currentPassword, row.password_hash)) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    db.prepare(`UPDATE users SET password_hash = ? WHERE id = ?`).run(
      hashPassword(newPassword),
      req.userId!
    );
    res.json({ ok: true });
  } catch (error) {
    return handleRouteError(res, error, 'auth-password');
  }
});

// ---------------- WORKSPACE CRUD & STATE ----------------

app.get('/api/workspace', requireAuth, generalLimiter, (req: AuthenticatedRequest, res) => {
  const user = {
    id: req.userId!,
    email: req.userEmail!,
    name: req.userName!,
    isDemo: Boolean(req.isDemo),
  };
  res.json({
    workspace: loadUserWorkspace(user),
    mentorMessages: loadMentorMessages(user.id),
  });
});

app.get(
  '/api/workspace/export',
  requireAuth,
  generalLimiter,
  (req: AuthenticatedRequest, res) => {
    const user = {
      id: req.userId!,
      email: req.userEmail!,
      name: req.userName!,
      isDemo: Boolean(req.isDemo),
    };
    const workspace = loadUserWorkspace(user);
    res.json({ exportedAt: new Date().toISOString(), workspace });
  }
);

app.post(
  '/api/workspace/reset',
  requireAuth,
  generalLimiter,
  (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const tables = [
        'student_profiles',
        'career_recommendations',
        'roadmaps',
        'roadmap_tasks',
        'skills',
        'assessments',
        'learning_progress',
        'projects',
        'resumes',
        'opportunities',
        'applications',
        'mock_interviews',
        'achievements',
        'activity_logs',
        'score_history',
        'mentor_messages',
      ];
      for (const table of tables) {
        db.prepare(`DELETE FROM ${table} WHERE user_id = ?`).run(userId);
      }
      seedStudentWorkspace(userId, req.userName || 'Student');
      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      res.json({
        workspace: loadUserWorkspace(user),
        mentorMessages: loadMentorMessages(userId),
      });
    } catch (error) {
      return handleRouteError(res, error, 'workspace-reset');
    }
  }
);

app.patch('/api/profile', requireAuth, generalLimiter, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.userId!;
    const body = req.body ?? {};
    const current = db
      .prepare(`SELECT * FROM student_profiles WHERE user_id = ?`)
      .get(userId) as Record<string, unknown> | undefined;
    if (!current) return res.status(404).json({ error: 'Profile not found.' });

    const name = sanitizeText(body.name, 100) || String(current.name);
    const college = sanitizeText(body.college, 160) ?? String(current.college);
    const degree = sanitizeText(body.degree, 80) || String(current.degree);
    const branch = sanitizeText(body.branch, 120) || String(current.branch);
    const year = sanitizeText(body.year, 40) || String(current.year);
    const graduationYear =
      sanitizeText(body.graduationYear, 10) || String(current.graduation_year);
    const targetRole =
      sanitizeText(body.targetRole, 120) || String(current.target_role);
    const weeklyHours =
      typeof body.weeklyHours === 'number'
        ? Math.min(60, Math.max(2, Math.round(body.weeklyHours)))
        : Number(current.weekly_hours);
    const weeklyGoalTarget =
      typeof body.weeklyGoalTarget === 'number'
        ? Math.min(25, Math.max(1, Math.round(body.weeklyGoalTarget)))
        : Number(current.weekly_goal_target);
    const headline =
      body.headline !== undefined
        ? sanitizeText(body.headline, 200)
        : String(current.headline);
    const bio =
      body.bio !== undefined ? sanitizeText(body.bio, 1200) : String(current.bio);
    const github =
      body.github !== undefined ? sanitizeText(body.github, 200) : String(current.github);
    const linkedin =
      body.linkedin !== undefined
        ? sanitizeText(body.linkedin, 200)
        : String(current.linkedin);
    const portfolioUrl =
      body.portfolioUrl !== undefined
        ? sanitizeText(body.portfolioUrl, 200)
        : String(current.portfolio_url);
    const experienceSummary =
      body.experienceSummary !== undefined
        ? sanitizeText(body.experienceSummary, 1000)
        : String(current.experience_summary);
    const shortTermGoal =
      body.shortTermGoal !== undefined
        ? sanitizeText(body.shortTermGoal, 400)
        : String(current.short_term_goal);
    const longTermGoal =
      body.longTermGoal !== undefined
        ? sanitizeText(body.longTermGoal, 400)
        : String(current.long_term_goal);

    const interests = Array.isArray(body.interests)
      ? body.interests.map((x: unknown) => sanitizeText(x, 60)).filter(Boolean)
      : safeJsonParse<string[]>(current.interests_json as string, []);
    const strengths = Array.isArray(body.strengths)
      ? body.strengths.map((x: unknown) => sanitizeText(x, 60)).filter(Boolean)
      : safeJsonParse<string[]>(current.strengths_json as string, []);
    const preferences = Array.isArray(body.preferences)
      ? body.preferences.map((x: unknown) => sanitizeText(x, 60)).filter(Boolean)
      : safeJsonParse<string[]>(current.preferences_json as string, []);

    db.prepare(
      `UPDATE student_profiles SET
        name = ?, college = ?, degree = ?, branch = ?, year = ?, graduation_year = ?,
        target_role = ?, weekly_hours = ?, weekly_goal_target = ?, headline = ?, bio = ?,
        github = ?, linkedin = ?, portfolio_url = ?, interests_json = ?, strengths_json = ?,
        preferences_json = ?, experience_summary = ?, short_term_goal = ?, long_term_goal = ?,
        updated_at = ?
       WHERE user_id = ?`
    ).run(
      name,
      college,
      degree,
      branch,
      year,
      graduationYear,
      targetRole,
      weeklyHours,
      weeklyGoalTarget,
      headline,
      bio,
      github,
      linkedin,
      portfolioUrl,
      JSON.stringify(interests),
      JSON.stringify(strengths),
      JSON.stringify(preferences),
      experienceSummary,
      shortTermGoal,
      longTermGoal,
      new Date().toISOString(),
      userId
    );

    db.prepare(`UPDATE users SET name = ? WHERE id = ?`).run(name, userId);
    logActivity(userId, 'Profile', 'Updated Career Profile', `Target: ${targetRole}`, 10);
    recordReadinessSnapshot(userId);

    const user = {
      id: userId,
      email: req.userEmail!,
      name,
      isDemo: Boolean(req.isDemo),
    };
    res.json({ workspace: loadUserWorkspace(user) });
  } catch (error) {
    return handleRouteError(res, error, 'update-profile');
  }
});

// Select recommended career track & auto-populate missing skills
app.post(
  '/api/discover/select',
  requireAuth,
  generalLimiter,
  (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const trackId = sanitizeText(req.body?.trackId, 100);
      const rows = db
        .prepare(`SELECT id, track_json FROM career_recommendations WHERE user_id = ?`)
        .all(userId) as { id: string; track_json: string }[];

      const match = rows.find((r) => {
        const parsed = safeJsonParse<{ id: string; title: string }>(r.track_json, {
          id: '',
          title: '',
        });
        return r.id === trackId || parsed.id === trackId;
      });
      if (!match) return res.status(404).json({ error: 'Recommended track not found.' });

      const track = safeJsonParse<{
        title: string;
        missingSkills?: string[];
        requiredSkills?: string[];
      }>(match.track_json, { title: '' });

      db.prepare(`UPDATE career_recommendations SET is_active = 0 WHERE user_id = ?`).run(
        userId
      );
      db.prepare(
        `UPDATE career_recommendations SET is_active = 1 WHERE id = ? AND user_id = ?`
      ).run(match.id, userId);

      db.prepare(
        `UPDATE student_profiles SET target_role = ?, updated_at = ? WHERE user_id = ?`
      ).run(track.title, new Date().toISOString(), userId);

      // Sync missing skills into skills table
      const existingSkills = (
        db.prepare(`SELECT LOWER(name) as n FROM skills WHERE user_id = ?`).all(userId) as {
          n: string;
        }[]
      ).map((r) => r.n);
      const existingSet = new Set(existingSkills);

      const candidates = track.missingSkills ?? track.requiredSkills ?? [];
      const insertSkill = db.prepare(
        `INSERT INTO skills (id, user_id, name, category, status, proficiency_level, target_level, priority, hours_estimate, why_it_matters)
         VALUES (?, ?, ?, 'Applied', 'queued', NULL, 80, 'High', 14, ?)`
      );
      for (const skillName of candidates) {
        if (!existingSet.has(skillName.toLowerCase())) {
          insertSkill.run(
            `sk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            userId,
            skillName,
            `Required for ${track.title}.`
          );
          existingSet.add(skillName.toLowerCase());
        }
      }

      logActivity(
        userId,
        'Career Discovery',
        'Selected Career Track',
        `Active target set to ${track.title}`,
        20
      );

      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      res.json({ workspace: loadUserWorkspace(user) });
    } catch (error) {
      return handleRouteError(res, error, 'discover-select');
    }
  }
);

// Skills CRUD
app.post('/api/skills', requireAuth, generalLimiter, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.userId!;
    const name = sanitizeText(req.body?.name, 80);
    if (!name) return res.status(400).json({ error: 'Skill name is required.' });

    const category = sanitizeText(req.body?.category, 30) || 'Applied';
    const priority = sanitizeText(req.body?.priority, 20) || 'Medium';
    const hoursEstimate = Math.min(120, Math.max(2, Number(req.body?.hoursEstimate) || 12));
    const targetLevel = Math.min(100, Math.max(40, Number(req.body?.targetLevel) || 80));
    const whyItMatters =
      sanitizeText(req.body?.whyItMatters, 300) ||
      'Supports target career readiness.';

    const id = `sk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    db.prepare(
      `INSERT INTO skills (id, user_id, name, category, status, proficiency_level, target_level, priority, hours_estimate, why_it_matters)
       VALUES (?, ?, ?, ?, 'queued', NULL, ?, ?, ?, ?)`
    ).run(id, userId, name, category, targetLevel, priority, hoursEstimate, whyItMatters);

    logActivity(userId, 'Skill Assessment', 'Added Skill', name, 10);
    const user = {
      id: userId,
      email: req.userEmail!,
      name: req.userName!,
      isDemo: Boolean(req.isDemo),
    };
    res.status(201).json({ workspace: loadUserWorkspace(user) });
  } catch (error) {
    return handleRouteError(res, error, 'add-skill');
  }
});

app.patch('/api/skills/:id', requireAuth, generalLimiter, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.userId!;
    const skillId = req.params.id;
    const row = db
      .prepare(`SELECT * FROM skills WHERE id = ? AND user_id = ?`)
      .get(skillId, userId) as Record<string, unknown> | undefined;
    if (!row) return res.status(404).json({ error: 'Skill not found.' });

    const status = req.body?.status ?? row.status;
    const priority = req.body?.priority ?? row.priority;
    const targetLevel =
      typeof req.body?.targetLevel === 'number'
        ? Math.min(100, Math.max(30, req.body.targetLevel))
        : Number(row.target_level);

    db.prepare(
      `UPDATE skills SET status = ?, priority = ?, target_level = ? WHERE id = ? AND user_id = ?`
    ).run(status, priority, targetLevel, skillId, userId);

    const user = {
      id: userId,
      email: req.userEmail!,
      name: req.userName!,
      isDemo: Boolean(req.isDemo),
    };
    res.json({ workspace: loadUserWorkspace(user) });
  } catch (error) {
    return handleRouteError(res, error, 'patch-skill');
  }
});

// Submit Assessment & ground skill/dimension proficiency
app.post(
  '/api/assessments/submit',
  requireAuth,
  generalLimiter,
  (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const { category, topic, questions, answers } = req.body ?? {};
      if (!Array.isArray(questions) || !Array.isArray(answers) || questions.length === 0) {
        return res.status(400).json({ error: 'Questions and answers are required.' });
      }

      let score = 0;
      const skillBreakdown = new Map<string, { correct: number; total: number }>();

      questions.forEach((q: { correctIndex: number; skillTag?: string }, idx: number) => {
        const isCorrect = Number(answers[idx]) === Number(q.correctIndex);
        if (isCorrect) score++;
        const tag = sanitizeText(q.skillTag, 60) || sanitizeText(topic, 60);
        const cur = skillBreakdown.get(tag) ?? { correct: 0, total: 0 };
        cur.total += 1;
        if (isCorrect) cur.correct += 1;
        skillBreakdown.set(tag, cur);
      });

      const maxScore = questions.length;
      const percentage = Math.round((score / maxScore) * 100);
      const feedback =
        percentage >= 80
          ? `Strong command of ${topic} (${score}/${maxScore}). Ready for applied system challenges.`
          : percentage >= 60
          ? `Solid baseline in ${topic} (${score}/${maxScore}). Review missed concepts and complete 1 hands-on drill.`
          : `Foundational gap detected in ${topic} (${score}/${maxScore}). Prioritize targeted practice before interviews.`;

      const id = `asmt-${Date.now()}`;
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO assessments (id, user_id, category, topic, score, max_score, percentage, feedback, questions_json, answers_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        userId,
        sanitizeText(category, 40) || 'Technical',
        sanitizeText(topic, 120) || 'General',
        score,
        maxScore,
        percentage,
        feedback,
        JSON.stringify(questions),
        JSON.stringify(answers),
        now
      );

      // Ground matching skills in DB with verified assessment score
      const userSkills = db
        .prepare(`SELECT id, name FROM skills WHERE user_id = ?`)
        .all(userId) as { id: string; name: string }[];

      for (const sk of userSkills) {
        const lowerName = sk.name.toLowerCase();
        const topicLower = String(topic || '').toLowerCase();
        if (lowerName.includes(topicLower) || topicLower.includes(lowerName)) {
          const nextStatus =
            percentage >= 80 ? 'mastered' : percentage >= 40 ? 'in_progress' : 'queued';
          db.prepare(
            `UPDATE skills SET proficiency_level = ?, status = ?, assessed_at = ? WHERE id = ? AND user_id = ?`
          ).run(percentage, nextStatus, now, sk.id, userId);
        }
      }

      logActivity(
        userId,
        'Skill Assessment',
        `Completed ${category} Assessment`,
        `${topic}: ${score}/${maxScore} (${percentage}%)`,
        35
      );
      recordReadinessSnapshot(userId);

      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      res.status(201).json({
        assessmentId: id,
        score,
        maxScore,
        percentage,
        feedback,
        workspace: loadUserWorkspace(user),
      });
    } catch (error) {
      return handleRouteError(res, error, 'submit-assessment');
    }
  }
);

// Roadmap CRUD (pause/resume, add task, toggle completion, edit deadline)
app.patch(
  '/api/roadmap/status',
  requireAuth,
  generalLimiter,
  (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const status = req.body?.status === 'paused' ? 'paused' : 'active';
      db.prepare(`UPDATE roadmaps SET status = ?, updated_at = ? WHERE user_id = ?`).run(
        status,
        new Date().toISOString(),
        userId
      );
      logActivity(
        userId,
        'My Roadmap',
        status === 'paused' ? 'Paused Roadmap' : 'Resumed Roadmap',
        `Roadmap status set to ${status}`,
        5
      );
      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      res.json({ workspace: loadUserWorkspace(user) });
    } catch (error) {
      return handleRouteError(res, error, 'roadmap-status');
    }
  }
);

app.post(
  '/api/roadmap/tasks',
  requireAuth,
  generalLimiter,
  (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const roadmap = db
        .prepare(`SELECT id FROM roadmaps WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1`)
        .get(userId) as { id: string } | undefined;
      if (!roadmap) return res.status(404).json({ error: 'Roadmap not found.' });

      const title = sanitizeText(req.body?.title, 160);
      const outcome = sanitizeText(req.body?.outcome, 300);
      if (!title || !outcome) {
        return res.status(400).json({ error: 'Task title and outcome are required.' });
      }

      const maxOrder = (
        db
          .prepare(`SELECT COALESCE(MAX(sort_order), 0) as m FROM roadmap_tasks WHERE roadmap_id = ?`)
          .get(roadmap.id) as { m: number }
      ).m;

      const id = `rt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      db.prepare(
        `INSERT INTO roadmap_tasks (
          id, roadmap_id, user_id, phase, week_label, day_label, task_type,
          title, outcome, due_date, linked_skills_json, resources_json,
          completed, completed_at, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', 0, NULL, ?)`
      ).run(
        id,
        roadmap.id,
        userId,
        sanitizeText(req.body?.phase, 40) || 'Core Depth',
        sanitizeText(req.body?.weekLabel, 40) || 'Custom Week',
        sanitizeText(req.body?.dayLabel, 40) || 'Sprint Task',
        sanitizeText(req.body?.taskType, 30) || 'learning',
        title,
        outcome,
        sanitizeText(req.body?.dueDate, 30) || new Date().toISOString().slice(0, 10),
        JSON.stringify(Array.isArray(req.body?.linkedSkills) ? req.body.linkedSkills : []),
        maxOrder + 1
      );

      logActivity(userId, 'My Roadmap', 'Added Roadmap Task', title, 10);
      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      res.status(201).json({ workspace: loadUserWorkspace(user) });
    } catch (error) {
      return handleRouteError(res, error, 'add-roadmap-task');
    }
  }
);

app.patch(
  '/api/roadmap/tasks/:id',
  requireAuth,
  generalLimiter,
  (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const taskId = req.params.id;
      const row = db
        .prepare(`SELECT * FROM roadmap_tasks WHERE id = ? AND user_id = ?`)
        .get(taskId, userId) as Record<string, unknown> | undefined;
      if (!row) return res.status(404).json({ error: 'Roadmap task not found.' });

      const completed =
        typeof req.body?.completed === 'boolean'
          ? req.body.completed
            ? 1
            : 0
          : Number(row.completed);
      const dueDate =
        req.body?.dueDate !== undefined
          ? sanitizeText(req.body.dueDate, 30)
          : String(row.due_date);
      const completedAt = completed ? new Date().toISOString() : null;

      db.prepare(
        `UPDATE roadmap_tasks SET completed = ?, completed_at = ?, due_date = ? WHERE id = ? AND user_id = ?`
      ).run(completed, completedAt, dueDate, taskId, userId);

      if (completed && !row.completed) {
        logActivity(userId, 'My Roadmap', 'Completed Task', String(row.title), 25);
        recordReadinessSnapshot(userId);
      }

      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      res.json({ workspace: loadUserWorkspace(user) });
    } catch (error) {
      return handleRouteError(res, error, 'patch-roadmap-task');
    }
  }
);

// Learning Hub CRUD
app.post('/api/learning', requireAuth, generalLimiter, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.userId!;
    const title = sanitizeText(req.body?.title, 180);
    const url = validateSafeUrl(req.body?.url);
    if (!title || !url) {
      return res
        .status(400)
        .json({ error: 'Resource title and valid http/https URL are required.' });
    }

    const id = `lr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    db.prepare(
      `INSERT INTO learning_progress (id, user_id, title, skill_name, level, format, url, estimated_hours, status, notes, verified_source, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'not_started', '', ?, ?)`
    ).run(
      id,
      userId,
      title,
      sanitizeText(req.body?.skillName, 80) || 'General',
      sanitizeText(req.body?.level, 30) || 'Intermediate',
      sanitizeText(req.body?.format, 30) || 'Course',
      url,
      Math.max(1, Math.min(200, Number(req.body?.estimatedHours) || 4)),
      req.body?.verifiedSource === false ? 0 : 1,
      new Date().toISOString()
    );

    logActivity(userId, 'Learning Hub', 'Saved Learning Resource', title, 10);
    const user = {
      id: userId,
      email: req.userEmail!,
      name: req.userName!,
      isDemo: Boolean(req.isDemo),
    };
    res.status(201).json({ workspace: loadUserWorkspace(user) });
  } catch (error) {
    return handleRouteError(res, error, 'add-learning');
  }
});

app.patch(
  '/api/learning/:id',
  requireAuth,
  generalLimiter,
  (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const id = req.params.id;
      const row = db
        .prepare(`SELECT * FROM learning_progress WHERE id = ? AND user_id = ?`)
        .get(id, userId) as Record<string, unknown> | undefined;
      if (!row) return res.status(404).json({ error: 'Learning resource not found.' });

      const rawStatus = req.body?.status;
      const status =
        rawStatus === 'not_started' ||
        rawStatus === 'in_progress' ||
        rawStatus === 'completed'
          ? rawStatus
          : String(row.status ?? 'not_started');
      const notes =
        req.body?.notes !== undefined
          ? sanitizeText(req.body.notes, 600)
          : String(row.notes ?? '');

      db.prepare(
        `UPDATE learning_progress SET status = ?, notes = ?, updated_at = ? WHERE id = ? AND user_id = ?`
      ).run(status, notes, new Date().toISOString(), id, userId);

      if (status === 'completed' && row.status !== 'completed') {
        logActivity(userId, 'Learning Hub', 'Completed Resource', String(row.title), 20);
      }

      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      res.json({ workspace: loadUserWorkspace(user) });
    } catch (error) {
      return handleRouteError(res, error, 'patch-learning');
    }
  }
);

// Projects CRUD
app.post('/api/projects', requireAuth, generalLimiter, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.userId!;
    const title = sanitizeText(req.body?.title, 160);
    const summary = sanitizeText(req.body?.summary, 500);
    if (!title || !summary) {
      return res.status(400).json({ error: 'Project title and summary are required.' });
    }

    const id = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const milestones = Array.isArray(req.body?.milestones)
      ? req.body.milestones
      : [
          { id: `pm-${Date.now()}-1`, label: 'Core architecture & data setup', done: false },
          { id: `pm-${Date.now()}-2`, label: 'Build primary workflow & tests', done: false },
          { id: `pm-${Date.now()}-3`, label: 'Document README & deploy demo', done: false },
        ];

    db.prepare(
      `INSERT INTO projects (
        id, user_id, title, difficulty, summary, problem_statement, architecture_notes,
        learning_objectives_json, evaluation_criteria_json, stack_json, linked_skills_json,
        milestones_json, status, image_url, repo_url, demo_url, resume_bullets_json, ai_review_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'planned', '', ?, ?, ?, NULL, ?)`
    ).run(
      id,
      userId,
      title,
      sanitizeText(req.body?.difficulty, 30) || 'Intermediate',
      summary,
      sanitizeText(req.body?.problemStatement, 600) || summary,
      sanitizeText(req.body?.architectureNotes, 800) || 'Modular full-stack design.',
      JSON.stringify(req.body?.learningObjectives ?? []),
      JSON.stringify(req.body?.evaluationCriteria ?? []),
      JSON.stringify(req.body?.stack ?? ['TypeScript']),
      JSON.stringify(req.body?.linkedSkills ?? []),
      JSON.stringify(milestones),
      validateSafeUrl(req.body?.repoUrl),
      validateSafeUrl(req.body?.demoUrl),
      JSON.stringify(req.body?.resumeBullets ?? []),
      new Date().toISOString()
    );

    logActivity(userId, 'Project Lab', 'Created Project', title, 20);
    recordReadinessSnapshot(userId);

    const user = {
      id: userId,
      email: req.userEmail!,
      name: req.userName!,
      isDemo: Boolean(req.isDemo),
    };
    res.status(201).json({ workspace: loadUserWorkspace(user) });
  } catch (error) {
    return handleRouteError(res, error, 'create-project');
  }
});

app.patch('/api/projects/:id', requireAuth, generalLimiter, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.userId!;
    const id = req.params.id;
    const row = db
      .prepare(`SELECT * FROM projects WHERE id = ? AND user_id = ?`)
      .get(id, userId) as Record<string, unknown> | undefined;
    if (!row) return res.status(404).json({ error: 'Project not found.' });

    const status = req.body?.status ?? row.status;
    const milestonesJson = Array.isArray(req.body?.milestones)
      ? JSON.stringify(req.body.milestones)
      : (row.milestones_json as string);
    const repoUrl =
      req.body?.repoUrl !== undefined
        ? req.body.repoUrl === ''
          ? ''
          : validateSafeUrl(req.body.repoUrl)
        : String(row.repo_url || '');
    const demoUrl =
      req.body?.demoUrl !== undefined
        ? req.body.demoUrl === ''
          ? ''
          : validateSafeUrl(req.body.demoUrl)
        : String(row.demo_url || '');
    const architectureNotes =
      req.body?.architectureNotes !== undefined
        ? sanitizeText(req.body.architectureNotes, 1200)
        : String(row.architecture_notes);

    db.prepare(
      `UPDATE projects SET status = ?, milestones_json = ?, repo_url = ?, demo_url = ?, architecture_notes = ?
       WHERE id = ? AND user_id = ?`
    ).run(status, milestonesJson, repoUrl, demoUrl, architectureNotes, id, userId);

    if (status === 'shipped' && row.status !== 'shipped') {
      logActivity(userId, 'Project Lab', 'Shipped Project', String(row.title), 50);
    }
    recordReadinessSnapshot(userId);

    const user = {
      id: userId,
      email: req.userEmail!,
      name: req.userName!,
      isDemo: Boolean(req.isDemo),
    };
    res.json({ workspace: loadUserWorkspace(user) });
  } catch (error) {
    return handleRouteError(res, error, 'patch-project');
  }
});

// Resume CRUD
app.put('/api/resume', requireAuth, generalLimiter, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.userId!;
    const body = req.body ?? {};
    const title = sanitizeText(body.title, 160) || 'Engineering Resume';
    const summary = sanitizeText(body.summary, 1500);
    const certifications = Array.isArray(body.certifications) ? body.certifications : [];
    const experience = Array.isArray(body.experience) ? body.experience : [];

    db.prepare(
      `UPDATE resumes SET title = ?, summary = ?, certifications_json = ?, experience_json = ?, updated_at = ?
       WHERE user_id = ?`
    ).run(
      title,
      summary,
      JSON.stringify(certifications),
      JSON.stringify(experience),
      new Date().toISOString(),
      userId
    );

    logActivity(userId, 'My Portfolio', 'Updated Resume Content', title, 10);
    recordReadinessSnapshot(userId);

    const user = {
      id: userId,
      email: req.userEmail!,
      name: req.userName!,
      isDemo: Boolean(req.isDemo),
    };
    res.json({ workspace: loadUserWorkspace(user) });
  } catch (error) {
    return handleRouteError(res, error, 'update-resume');
  }
});

// Opportunities CRUD
app.post(
  '/api/opportunities',
  requireAuth,
  generalLimiter,
  (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const title = sanitizeText(req.body?.title, 180);
      const organizer = sanitizeText(req.body?.organizer, 140);
      const url = validateSafeUrl(req.body?.url);
      if (!title || !organizer || !url) {
        return res.status(400).json({
          error: 'Opportunity title, organizer, and a valid http/https URL are required.',
        });
      }

      const id = `opp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      db.prepare(
        `INSERT INTO opportunities (
          id, user_id, title, organizer, type, location, is_remote, deadline,
          fit_reason, recommended_skills_json, url, source_verified, saved, applied, notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 0, '', ?)`
      ).run(
        id,
        userId,
        title,
        organizer,
        sanitizeText(req.body?.type, 40) || 'Hackathon',
        sanitizeText(req.body?.location, 100) || 'Remote',
        req.body?.isRemote ? 1 : 0,
        sanitizeText(req.body?.deadline, 60) || 'Check listing',
        sanitizeText(req.body?.fitReason, 300) || 'Saved by student for career alignment.',
        JSON.stringify(
          Array.isArray(req.body?.recommendedSkills) ? req.body.recommendedSkills : []
        ),
        url,
        new Date().toISOString()
      );

      logActivity(userId, 'Opportunities', 'Saved Opportunity', title, 10);
      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      res.status(201).json({ workspace: loadUserWorkspace(user) });
    } catch (error) {
      return handleRouteError(res, error, 'create-opportunity');
    }
  }
);

app.patch(
  '/api/opportunities/:id',
  requireAuth,
  generalLimiter,
  (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const id = req.params.id;
      const row = db
        .prepare(`SELECT * FROM opportunities WHERE id = ? AND user_id = ?`)
        .get(id, userId) as Record<string, unknown> | undefined;
      if (!row) return res.status(404).json({ error: 'Opportunity not found.' });

      const saved =
        typeof req.body?.saved === 'boolean' ? (req.body.saved ? 1 : 0) : Number(row.saved);
      const applied =
        typeof req.body?.applied === 'boolean'
          ? req.body.applied
            ? 1
            : 0
          : Number(row.applied);

      db.prepare(
        `UPDATE opportunities SET saved = ?, applied = ? WHERE id = ? AND user_id = ?`
      ).run(saved, applied, id, userId);

      if (applied && !row.applied) {
        logActivity(userId, 'Opportunities', 'Applied to Opportunity', String(row.title), 20);
      }

      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      res.json({ workspace: loadUserWorkspace(user) });
    } catch (error) {
      return handleRouteError(res, error, 'patch-opportunity');
    }
  }
);

// Job Applications Tracker CRUD
app.post('/api/jobs', requireAuth, generalLimiter, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.userId!;
    const role = sanitizeText(req.body?.role, 140);
    const company = sanitizeText(req.body?.company, 120);
    if (!role || !company) {
      return res.status(400).json({ error: 'Role title and company are required.' });
    }

    const id = `job-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    db.prepare(
      `INSERT INTO applications (
        id, user_id, role, company, type, location, is_remote, compensation,
        stage, deadline, required_skills_json, jd_summary, application_url, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Target', ?, ?, ?, ?, ?)`
    ).run(
      id,
      userId,
      role,
      company,
      sanitizeText(req.body?.type, 30) || 'Internship',
      sanitizeText(req.body?.location, 100) || 'Bengaluru / Remote',
      req.body?.isRemote ? 1 : 0,
      sanitizeText(req.body?.compensation, 60) || 'Listed on posting',
      sanitizeText(req.body?.deadline, 40) || '',
      JSON.stringify(
        Array.isArray(req.body?.requiredSkills) ? req.body.requiredSkills : []
      ),
      sanitizeText(req.body?.jdSummary, 1000) || 'Student-tracked role application.',
      validateSafeUrl(req.body?.applicationUrl),
      new Date().toISOString()
    );

    logActivity(userId, 'Opportunities', 'Tracked Application', `${role} at ${company}`, 15);
    const user = {
      id: userId,
      email: req.userEmail!,
      name: req.userName!,
      isDemo: Boolean(req.isDemo),
    };
    res.status(201).json({ workspace: loadUserWorkspace(user) });
  } catch (error) {
    return handleRouteError(res, error, 'create-job');
  }
});

app.patch('/api/jobs/:id', requireAuth, generalLimiter, (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.userId!;
    const id = req.params.id;
    const row = db
      .prepare(`SELECT * FROM applications WHERE id = ? AND user_id = ?`)
      .get(id, userId) as Record<string, unknown> | undefined;
    if (!row) return res.status(404).json({ error: 'Application not found.' });

    const stage = sanitizeText(req.body?.stage, 30) || String(row.stage);
    db.prepare(`UPDATE applications SET stage = ? WHERE id = ? AND user_id = ?`).run(
      stage,
      id,
      userId
    );
    logActivity(
      userId,
      'Opportunities',
      'Updated Application Stage',
      `${row.role} at ${row.company} → ${stage}`,
      10
    );

    const user = {
      id: userId,
      email: req.userEmail!,
      name: req.userName!,
      isDemo: Boolean(req.isDemo),
    };
    res.json({ workspace: loadUserWorkspace(user) });
  } catch (error) {
    return handleRouteError(res, error, 'patch-job');
  }
});

// ---------------- AI ENDPOINTS (RATE-LIMITED & USER-SCOPED) ----------------

app.post('/api/ai/discover', requireAuth, aiLimiter, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.userId!;
    const user = {
      id: userId,
      email: req.userEmail!,
      name: req.userName!,
      isDemo: Boolean(req.isDemo),
    };
    const ws = loadUserWorkspace(user);
    const existingSkills = ws.skills.map((s) => s.name);

    const tracks = await generateCareerRecommendations(userId, {
      degree: sanitizeText(req.body?.degree, 80) || ws.profile.degree,
      branch: sanitizeText(req.body?.branch, 120) || ws.profile.branch,
      year: sanitizeText(req.body?.year, 40) || ws.profile.year,
      existingSkills: Array.isArray(req.body?.existingSkills)
        ? req.body.existingSkills
        : existingSkills,
      interests: Array.isArray(req.body?.interests)
        ? req.body.interests
        : ws.profile.interests,
      strengths: Array.isArray(req.body?.strengths)
        ? req.body.strengths
        : ws.profile.strengths,
      preferences: Array.isArray(req.body?.preferences)
        ? req.body.preferences
        : ws.profile.preferences,
      experienceSummary:
        sanitizeText(req.body?.experienceSummary, 800) || ws.profile.experienceSummary,
      shortTermGoal:
        sanitizeText(req.body?.shortTermGoal, 400) || ws.profile.shortTermGoal,
      longTermGoal: sanitizeText(req.body?.longTermGoal, 400) || ws.profile.longTermGoal,
      clarityQuestion:
        sanitizeText(req.body?.clarityQuestion, 400) ||
        'Which career path gives the strongest long-term trajectory?',
    });

    const now = new Date().toISOString();
    db.prepare(`DELETE FROM career_recommendations WHERE user_id = ?`).run(userId);
    const insertRec = db.prepare(
      `INSERT INTO career_recommendations (id, user_id, track_json, is_active, created_at)
       VALUES (?, ?, ?, ?, ?)`
    );
    tracks.forEach((t, idx) => {
      insertRec.run(
        `rec-${Date.now()}-${idx}`,
        userId,
        JSON.stringify(t),
        t.title.toLowerCase() === ws.profile.targetRole.toLowerCase() ? 1 : 0,
        now
      );
    });

    logActivity(
      userId,
      'Career Discovery',
      'Ran AI Career Discovery',
      `Evaluated ${tracks.length} matched career paths`,
      20
    );

    res.json({ workspace: loadUserWorkspace(user) });
  } catch (error) {
    return handleRouteError(res, error, 'ai-discover');
  }
});

app.post('/api/ai/next-move', requireAuth, aiLimiter, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.userId!;
    const user = {
      id: userId,
      email: req.userEmail!,
      name: req.userName!,
      isDemo: Boolean(req.isDemo),
    };
    const ws = loadUserWorkspace(user);
    const unassessed = ws.readiness.dimensions
      .filter((d) => !d.assessed)
      .map((d) => d.label);

    const nextMove = await generateNextBestCareerMove(userId, {
      profile: {
        branch: ws.profile.branch,
        year: ws.profile.year,
        targetRole: ws.profile.targetRole,
        weeklyHours: ws.profile.weeklyHours,
      },
      readiness: ws.readiness,
      pendingTasksCount: ws.roadmapTasks.filter((t) => !t.completed).length,
      shippedProjectsCount: ws.projects.filter((p) => p.status === 'shipped').length,
      unassessedDimensions: unassessed,
    });

    res.json({ nextMove });
  } catch (error) {
    return handleRouteError(res, error, 'ai-next-move');
  }
});

app.post(
  '/api/ai/assessment/generate',
  requireAuth,
  aiLimiter,
  async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      const ws = loadUserWorkspace(user);
      const category = (sanitizeText(req.body?.category, 30) ||
        'Technical') as AssessmentCategory;
      const topic = sanitizeText(req.body?.topic, 120) || ws.profile.targetRole;

      const questions = await generateAssessmentQuestions(userId, {
        category,
        topic,
        targetRole: ws.profile.targetRole,
        questionCount: Number(req.body?.questionCount) || 5,
      });

      res.json({ questions });
    } catch (error) {
      return handleRouteError(res, error, 'ai-assessment-generate');
    }
  }
);

app.post(
  '/api/ai/skill-sprint',
  requireAuth,
  aiLimiter,
  async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const skillId = sanitizeText(req.body?.skillId, 100);
      const row = db
        .prepare(`SELECT * FROM skills WHERE id = ? AND user_id = ?`)
        .get(skillId, userId) as Record<string, unknown> | undefined;
      if (!row) return res.status(404).json({ error: 'Skill not found.' });

      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      const ws = loadUserWorkspace(user);
      const currentSkills = ws.skills
        .filter((s) => s.status === 'mastered')
        .map((s) => s.name);

      const studyPlan = await generateSkillStudySprint(userId, {
        skillName: String(row.name),
        targetRole: ws.profile.targetRole,
        currentSkills,
      });

      db.prepare(`UPDATE skills SET study_plan_json = ? WHERE id = ? AND user_id = ?`).run(
        JSON.stringify(studyPlan),
        skillId,
        userId
      );

      res.json({ workspace: loadUserWorkspace(user) });
    } catch (error) {
      return handleRouteError(res, error, 'ai-skill-sprint');
    }
  }
);

app.post(
  '/api/ai/roadmap/generate',
  requireAuth,
  aiLimiter,
  async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const horizon = (sanitizeText(req.body?.horizon, 20) || '90-day') as RoadmapHorizon;
      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      const ws = loadUserWorkspace(user);

      const generated = await generateAdaptiveRoadmap(userId, {
        targetRole: ws.profile.targetRole,
        horizon,
        branch: ws.profile.branch,
        year: ws.profile.year,
        weeklyHours: ws.profile.weeklyHours,
        masteredSkills: ws.skills
          .filter((s) => s.status === 'mastered')
          .map((s) => s.name),
        missingSkills: ws.skills
          .filter((s) => s.status !== 'mastered')
          .map((s) => s.name),
        completedTaskTitles: ws.roadmapTasks
          .filter((t) => t.completed)
          .map((t) => t.title),
      });

      const now = new Date().toISOString();
      const roadmapId = ws.roadmapPlan.id;
      db.prepare(
        `INSERT OR REPLACE INTO roadmaps (id, user_id, title, target_role, horizon, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'active', ?, ?)`
      ).run(
        roadmapId,
        userId,
        generated.planTitle,
        ws.profile.targetRole,
        horizon,
        now,
        now
      );

      db.prepare(`DELETE FROM roadmap_tasks WHERE roadmap_id = ? AND user_id = ?`).run(
        roadmapId,
        userId
      );

      const insertTask = db.prepare(
        `INSERT INTO roadmap_tasks (
          id, roadmap_id, user_id, phase, week_label, day_label, task_type,
          title, outcome, due_date, linked_skills_json, resources_json,
          completed, completed_at, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?)`
      );

      generated.tasks.forEach((t, idx) => {
        insertTask.run(
          `rt-${Date.now()}-${idx}`,
          roadmapId,
          userId,
          t.phase,
          t.weekLabel,
          t.dayLabel,
          t.taskType,
          t.title,
          t.outcome,
          t.dueDate,
          JSON.stringify(t.linkedSkills ?? []),
          JSON.stringify(t.resources ?? []),
          idx
        );
      });

      logActivity(
        userId,
        'My Roadmap',
        `Generated ${horizon} Roadmap`,
        generated.planTitle,
        25
      );

      res.json({ workspace: loadUserWorkspace(user) });
    } catch (error) {
      return handleRouteError(res, error, 'ai-roadmap-generate');
    }
  }
);

app.post(
  '/api/ai/roadmap/ask-task',
  requireAuth,
  aiLimiter,
  async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const taskId = sanitizeText(req.body?.taskId, 100);
      const question = sanitizeText(req.body?.question, 500);
      if (!question) return res.status(400).json({ error: 'Question is required.' });

      const task = db
        .prepare(`SELECT title, outcome FROM roadmap_tasks WHERE id = ? AND user_id = ?`)
        .get(taskId, userId) as { title: string; outcome: string } | undefined;
      if (!task) return res.status(404).json({ error: 'Task not found.' });

      const profile = db
        .prepare(`SELECT target_role FROM student_profiles WHERE user_id = ?`)
        .get(userId) as { target_role: string } | undefined;

      const guidance = await askRoadmapTaskMentor(userId, {
        targetRole: profile?.target_role || 'Software Engineer',
        taskTitle: task.title,
        taskOutcome: task.outcome,
        question,
      });

      res.json({ guidance });
    } catch (error) {
      return handleRouteError(res, error, 'ai-roadmap-ask-task');
    }
  }
);

app.post(
  '/api/ai/learning/search',
  requireAuth,
  aiLimiter,
  async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const skillName = sanitizeText(req.body?.skillName, 100);
      const level = sanitizeText(req.body?.level, 30) || 'Intermediate';
      if (!skillName) return res.status(400).json({ error: 'Skill name is required.' });

      const profile = db
        .prepare(`SELECT target_role FROM student_profiles WHERE user_id = ?`)
        .get(userId) as { target_role: string } | undefined;

      const result = await searchVerifiedLearningResources(userId, {
        skillName,
        level,
        targetRole: profile?.target_role || 'Software Engineer',
      });

      res.json(result);
    } catch (error) {
      return handleRouteError(res, error, 'ai-learning-search');
    }
  }
);

app.post(
  '/api/ai/projects/generate',
  requireAuth,
  aiLimiter,
  async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      const ws = loadUserWorkspace(user);
      const difficulty = (sanitizeText(req.body?.difficulty, 20) ||
        'Intermediate') as DifficultyLevel;
      const focusDomain =
        sanitizeText(req.body?.focusDomain, 240) ||
        'Developer tools or campus workflow automation';

      const skillsToPractice = ws.skills
        .filter((s) => s.status !== 'mastered')
        .map((s) => s.name);

      const blueprint = await generateProjectBlueprint(userId, {
        targetRole: ws.profile.targetRole,
        difficulty,
        skillsToPractice,
        focusDomain,
      });

      const id = `proj-${Date.now()}`;
      const milestones = blueprint.milestoneLabels.map((label, idx) => ({
        id: `pm-${Date.now()}-${idx}`,
        label,
        done: false,
      }));

      db.prepare(
        `INSERT INTO projects (
          id, user_id, title, difficulty, summary, problem_statement, architecture_notes,
          learning_objectives_json, evaluation_criteria_json, stack_json, linked_skills_json,
          milestones_json, status, image_url, repo_url, demo_url, resume_bullets_json, ai_review_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'planned', '', '', '', ?, NULL, ?)`
      ).run(
        id,
        userId,
        blueprint.title,
        blueprint.difficulty,
        blueprint.summary,
        blueprint.problemStatement,
        blueprint.architectureNotes,
        JSON.stringify(blueprint.learningObjectives),
        JSON.stringify(blueprint.evaluationCriteria),
        JSON.stringify(blueprint.stack),
        JSON.stringify(blueprint.linkedSkills),
        JSON.stringify(milestones),
        JSON.stringify(blueprint.resumeBullets),
        new Date().toISOString()
      );

      logActivity(userId, 'Project Lab', 'Generated AI Project', blueprint.title, 20);
      recordReadinessSnapshot(userId);

      res.status(201).json({ workspace: loadUserWorkspace(user) });
    } catch (error) {
      return handleRouteError(res, error, 'ai-projects-generate');
    }
  }
);

app.post(
  '/api/ai/projects/:id/review',
  requireAuth,
  aiLimiter,
  async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const projectId = req.params.id;
      const row = db
        .prepare(`SELECT * FROM projects WHERE id = ? AND user_id = ?`)
        .get(projectId, userId) as Record<string, unknown> | undefined;
      if (!row) return res.status(404).json({ error: 'Project not found.' });

      const profile = db
        .prepare(`SELECT target_role FROM student_profiles WHERE user_id = ?`)
        .get(userId) as { target_role: string } | undefined;

      const review = await reviewStudentProject(userId, {
        targetRole: profile?.target_role || 'Software Engineer',
        title: String(row.title),
        summary: String(row.summary),
        problemStatement: String(row.problem_statement),
        architectureNotes: String(row.architecture_notes),
        stack: safeJsonParse<string[]>(row.stack_json as string, []),
        repoUrl: row.repo_url ? String(row.repo_url) : undefined,
      });

      const fullReview = {
        ...review,
        reviewedAt: new Date().toISOString(),
      };

      db.prepare(`UPDATE projects SET ai_review_json = ? WHERE id = ? AND user_id = ?`).run(
        JSON.stringify(fullReview),
        projectId,
        userId
      );

      logActivity(userId, 'Project Lab', 'Reviewed Project Architecture', String(row.title), 20);
      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      res.json({ workspace: loadUserWorkspace(user) });
    } catch (error) {
      return handleRouteError(res, error, 'ai-projects-review');
    }
  }
);

app.post(
  '/api/ai/resume/analyze',
  requireAuth,
  aiLimiter,
  async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      const ws = loadUserWorkspace(user);
      const targetJobDescription = sanitizeText(req.body?.targetJobDescription, 2000);

      const analysis = await analyzeResumeAndIdentity(userId, {
        targetRole: ws.profile.targetRole,
        headline: ws.profile.headline,
        summary: ws.resume.summary,
        skills: ws.skills,
        projects: ws.projects,
        certifications: ws.resume.certifications,
        experience: ws.resume.experience,
        targetJobDescription: targetJobDescription || undefined,
      });

      const atsAnalysis = {
        atsScore: analysis.atsScore,
        matchedKeywords: analysis.matchedKeywords,
        missingKeywords: analysis.missingKeywords,
        sectionFeedback: analysis.sectionFeedback,
        improvedSummary: analysis.improvedSummary,
        analyzedAt: new Date().toISOString(),
      };

      db.prepare(
        `UPDATE resumes SET ats_analysis_json = ?, linkedin_suggestions_json = ?, updated_at = ? WHERE user_id = ?`
      ).run(
        JSON.stringify(atsAnalysis),
        JSON.stringify(analysis.linkedinSuggestions),
        new Date().toISOString(),
        userId
      );

      logActivity(
        userId,
        'My Portfolio',
        'Completed ATS Resume Audit',
        `ATS Score: ${analysis.atsScore}/100`,
        25
      );
      recordReadinessSnapshot(userId);

      res.json({
        headlineSuggestion: analysis.headlineSuggestion,
        workspace: loadUserWorkspace(user),
      });
    } catch (error) {
      return handleRouteError(res, error, 'ai-resume-analyze');
    }
  }
);

app.post(
  '/api/ai/opportunities/search',
  requireAuth,
  aiLimiter,
  async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      const ws = loadUserWorkspace(user);
      const category = sanitizeText(req.body?.category, 60) || 'Internships & Hackathons';
      const location = sanitizeText(req.body?.location, 80) || 'India / Remote';

      const result = await searchVerifiedOpportunities(userId, {
        category,
        location,
        targetRole: ws.profile.targetRole,
        skills: ws.skills.map((s) => s.name),
      });

      res.json(result);
    } catch (error) {
      return handleRouteError(res, error, 'ai-opportunities-search');
    }
  }
);

app.post(
  '/api/ai/placement/question',
  requireAuth,
  aiLimiter,
  async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      const ws = loadUserWorkspace(user);
      const track = (sanitizeText(req.body?.track, 30) || 'Technical') as
        | 'Technical'
        | 'HR'
        | 'Profile-Based';
      const topic = sanitizeText(req.body?.topic, 120) || 'System Architecture & DSA';

      const q = await generatePlacementDrillQuestion(userId, {
        track,
        topic,
        targetRole: ws.profile.targetRole,
        projectsSummary: ws.projects
          .map((p) => `${p.title} (${p.stack.join(', ')})`)
          .join('; '),
        skillsSummary: ws.skills.map((s) => `${s.name} (${s.status})`).join(', '),
      });

      res.json(q);
    } catch (error) {
      return handleRouteError(res, error, 'ai-placement-question');
    }
  }
);

app.post(
  '/api/ai/placement/evaluate',
  requireAuth,
  aiLimiter,
  async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      const ws = loadUserWorkspace(user);

      const interviewType = sanitizeText(req.body?.interviewType, 30) || 'Technical';
      const topic = sanitizeText(req.body?.topic, 120) || 'Engineering';
      const question = sanitizeText(req.body?.question, 600);
      const candidateAnswer = sanitizeText(req.body?.candidateAnswer, 3000);
      const jobId = req.body?.jobId ? sanitizeText(req.body.jobId, 100) : null;

      if (!question || !candidateAnswer) {
        return res
          .status(400)
          .json({ error: 'Interview question and candidate answer are required.' });
      }

      const evalResult = await evaluateMockInterviewAnswer(userId, {
        interviewType,
        topic,
        targetRole: ws.profile.targetRole,
        question,
        candidateAnswer,
        projectsSummary: ws.projects
          .map((p) => `${p.title}: ${p.summary}`)
          .join(' | '),
      });

      const id = `mi-${Date.now()}`;
      db.prepare(
        `INSERT INTO mock_interviews (id, user_id, job_id, interview_type, topic, question, candidate_answer, score, evaluation_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        userId,
        jobId,
        interviewType,
        topic,
        question,
        candidateAnswer,
        evalResult.score,
        JSON.stringify({
          clarityFeedback: evalResult.clarityFeedback,
          technicalDepthFeedback: evalResult.technicalDepthFeedback,
          revisedSampleAnswer: evalResult.revisedSampleAnswer,
          nextFollowUpQuestion: evalResult.nextFollowUpQuestion,
        }),
        new Date().toISOString()
      );

      logActivity(
        userId,
        'Placement Prep',
        `Completed ${interviewType} Mock Round`,
        `${topic}: Scored ${evalResult.score}/100`,
        30
      );
      recordReadinessSnapshot(userId);

      res.status(201).json({
        evaluation: evalResult,
        workspace: loadUserWorkspace(user),
      });
    } catch (error) {
      return handleRouteError(res, error, 'ai-placement-evaluate');
    }
  }
);

app.post(
  '/api/ai/mentor/chat',
  requireAuth,
  aiLimiter,
  async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const message = sanitizeText(req.body?.message, 1500);
      const activeModule = sanitizeText(req.body?.activeModule, 40) || 'dashboard';
      if (!message) return res.status(400).json({ error: 'Message cannot be empty.' });

      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      const ws = loadUserWorkspace(user);

      const nowUser = new Date().toISOString();
      db.prepare(
        `INSERT INTO mentor_messages (id, user_id, role, content, actions_json, created_at)
         VALUES (?, ?, 'user', ?, '[]', ?)`
      ).run(`mmsg-${Date.now()}-u`, userId, message, nowUser);

      const response = await runCareerMentorTurn(userId, {
        message,
        workspace: ws,
        activeModule: activeModule as Parameters<typeof runCareerMentorTurn>[1]['activeModule'],
      });

      const nowAgent = new Date().toISOString();
      db.prepare(
        `INSERT INTO mentor_messages (id, user_id, role, content, actions_json, created_at)
         VALUES (?, ?, 'agent', ?, ?, ?)`
      ).run(
        `mmsg-${Date.now()}-a`,
        userId,
        response.reply,
        JSON.stringify(response.actions),
        nowAgent
      );

      res.json({
        mentorMessages: loadMentorMessages(userId),
      });
    } catch (error) {
      return handleRouteError(res, error, 'ai-mentor-chat');
    }
  }
);

app.post(
  '/api/mentor/apply-action',
  requireAuth,
  generalLimiter,
  (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;
      const messageId = sanitizeText(req.body?.messageId, 100);
      const actionId = sanitizeText(req.body?.actionId, 100);

      const msgRow = db
        .prepare(`SELECT actions_json FROM mentor_messages WHERE id = ? AND user_id = ?`)
        .get(messageId, userId) as { actions_json: string } | undefined;
      if (!msgRow) return res.status(404).json({ error: 'Mentor message not found.' });

      const actions = safeJsonParse<
        { id: string; type: string; label: string; payload: Record<string, unknown>; applied?: boolean }[]
      >(msgRow.actions_json, []);
      const target = actions.find((a) => a.id === actionId);
      if (!target) return res.status(404).json({ error: 'Action not found.' });
      if (target.applied) {
        const user = {
          id: userId,
          email: req.userEmail!,
          name: req.userName!,
          isDemo: Boolean(req.isDemo),
        };
        return res.json({
          workspace: loadUserWorkspace(user),
          mentorMessages: loadMentorMessages(userId),
        });
      }

      const p = target.payload ?? {};
      const now = new Date().toISOString();

      if (target.type === 'SET_TARGET_ROLE' && typeof p.targetRole === 'string') {
        db.prepare(`UPDATE student_profiles SET target_role = ?, updated_at = ? WHERE user_id = ?`).run(
          sanitizeText(p.targetRole, 120),
          now,
          userId
        );
      } else if (target.type === 'UPDATE_HEADLINE' && typeof p.headline === 'string') {
        db.prepare(`UPDATE student_profiles SET headline = ?, updated_at = ? WHERE user_id = ?`).run(
          sanitizeText(p.headline, 200),
          now,
          userId
        );
      } else if (target.type === 'ADD_SKILL' && typeof p.name === 'string') {
        db.prepare(
          `INSERT INTO skills (id, user_id, name, category, status, proficiency_level, target_level, priority, hours_estimate, why_it_matters)
           VALUES (?, ?, ?, ?, 'queued', NULL, 80, 'High', ?, ?)`
        ).run(
          `sk-ag-${Date.now()}`,
          userId,
          sanitizeText(p.name, 80),
          sanitizeText(p.category, 30) || 'Applied',
          Number(p.hoursEstimate) || 12,
          sanitizeText(p.whyItMatters, 300) || 'Recommended by AI Career Mentor.'
        );
      } else if (target.type === 'ADD_ROADMAP_TASK' && typeof p.title === 'string') {
        const rmp = db
          .prepare(`SELECT id FROM roadmaps WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1`)
          .get(userId) as { id: string } | undefined;
        if (rmp) {
          db.prepare(
            `INSERT INTO roadmap_tasks (
              id, roadmap_id, user_id, phase, week_label, day_label, task_type,
              title, outcome, due_date, linked_skills_json, resources_json, completed, completed_at, sort_order
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', '[]', 0, NULL, 99)`
          ).run(
            `rt-ag-${Date.now()}`,
            rmp.id,
            userId,
            sanitizeText(p.phase, 40) || 'Core Depth',
            sanitizeText(p.weekLabel, 40) || 'Next Sprint',
            sanitizeText(p.dayLabel, 40) || 'Action Item',
            sanitizeText(p.taskType, 30) || 'learning',
            sanitizeText(p.title, 160),
            sanitizeText(p.outcome, 300) || 'Complete task deliverable.',
            now.slice(0, 10)
          );
        }
      } else if (target.type === 'ADD_PROJECT' && typeof p.title === 'string') {
        db.prepare(
          `INSERT INTO projects (
            id, user_id, title, difficulty, summary, problem_statement, architecture_notes,
            learning_objectives_json, evaluation_criteria_json, stack_json, linked_skills_json,
            milestones_json, status, image_url, repo_url, demo_url, resume_bullets_json, ai_review_json, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, '[]', '[]', ?, ?, ?, 'planned', '', '', '', '[]', NULL, ?)`
        ).run(
          `proj-ag-${Date.now()}`,
          userId,
          sanitizeText(p.title, 160),
          sanitizeText(p.difficulty, 30) || 'Intermediate',
          sanitizeText(p.summary, 400) || 'Scoped via AI Career Mentor.',
          sanitizeText(p.problemStatement, 600) || 'Solve a real engineering workflow challenge.',
          sanitizeText(p.architectureNotes, 800) || 'Modular typed backend and frontend.',
          JSON.stringify(Array.isArray(p.stack) ? p.stack : ['TypeScript']),
          JSON.stringify(Array.isArray(p.linkedSkills) ? p.linkedSkills : []),
          JSON.stringify([
            { id: `pm-${Date.now()}-1`, label: 'Core implementation', done: false },
            { id: `pm-${Date.now()}-2`, label: 'Tests & documentation', done: false },
          ]),
          now
        );
      } else if (target.type === 'SAVE_OPPORTUNITY' && typeof p.opportunityId === 'string') {
        db.prepare(`UPDATE opportunities SET saved = 1 WHERE id = ? AND user_id = ?`).run(
          p.opportunityId,
          userId
        );
      } else if (target.type === 'ADD_JOB_TARGET' && typeof p.role === 'string') {
        db.prepare(
          `INSERT INTO applications (
            id, user_id, role, company, type, location, is_remote, compensation,
            stage, deadline, required_skills_json, jd_summary, application_url, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, 'Target', '', ?, ?, '', ?)`
        ).run(
          `job-ag-${Date.now()}`,
          userId,
          sanitizeText(p.role, 140),
          sanitizeText(p.company, 120) || 'Target Company',
          sanitizeText(p.type, 30) || 'Internship',
          sanitizeText(p.location, 100) || 'Remote / Hybrid',
          sanitizeText(p.compensation, 60) || 'Listed on posting',
          JSON.stringify(Array.isArray(p.requiredSkills) ? p.requiredSkills : []),
          sanitizeText(p.jdSummary, 600) || 'Tracked via AI Career Mentor.',
          now
        );
      }

      const updatedActions = actions.map((a) =>
        a.id === actionId ? { ...a, applied: true } : a
      );
      db.prepare(
        `UPDATE mentor_messages SET actions_json = ? WHERE id = ? AND user_id = ?`
      ).run(JSON.stringify(updatedActions), messageId, userId);

      logActivity(userId, 'AI Career Mentor', 'Applied Mentor Action', target.label, 15);
      recordReadinessSnapshot(userId);

      const user = {
        id: userId,
        email: req.userEmail!,
        name: req.userName!,
        isDemo: Boolean(req.isDemo),
      };
      res.json({
        workspace: loadUserWorkspace(user),
        mentorMessages: loadMentorMessages(userId),
      });
    } catch (error) {
      return handleRouteError(res, error, 'mentor-apply-action');
    }
  }
);

// Unmatched /api/* routes always return clean JSON 404 (never fall through to HTML)
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  const production = isProductionRuntime();
  const distDir = resolveDistDir();

  console.info(
    `[CareerOS Startup] mode=${production ? 'production' : 'development'} port=${PORT} cwd=${process.cwd()} distReady=${Boolean(distDir)} geminiConfigured=${Boolean(process.env.GEMINI_API_KEY)}`
  );

  if (!production) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (distDir) {
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=3600');
          }
        },
      })
    );

    // SPA fallback routing for /, /dashboard, /settings, /profile, etc.
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        return next();
      }
      if (
        req.path.startsWith('/assets/') ||
        /\.(js|css|map|svg|png|jpe?g|webp|ico|woff2?|txt|json)$/i.test(req.path)
      ) {
        return res
          .status(404)
          .type('html')
          .send(
            renderSafeErrorPage(
              404,
              'Resource Not Found',
              'The requested asset or file could not be found.'
            )
          );
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      return res.sendFile(path.join(distDir, 'index.html'), (err) => {
        if (err) next(err);
      });
    });
  } else {
    console.error(
      '[CareerOS Startup Error] Production frontend build directory (dist/index.html) was not found. Ensure buildCommand runs "npm run build".'
    );
    app.get('*', (_req, res) => {
      res
        .status(503)
        .type('html')
        .send(
          renderSafeErrorPage(
            503,
            'Application Build Unavailable',
            'The web interface bundle has not been generated yet. Please verify the deployment build command runs "npm run build" and redeploy.'
          )
        );
    });
  }

  // Production-safe global error handler (never exposes raw Express stack traces)
  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      const safeMsg = err instanceof Error ? err.message : 'Unexpected server error';
      console.error(`[CareerOS Unhandled Error] path=${req.path} message=${safeMsg}`);
      if (res.headersSent) return;

      if (req.path.startsWith('/api')) {
        const status =
          typeof (err as { status?: number })?.status === 'number'
            ? (err as { status: number }).status
            : 500;
        return res.status(status).json({
          error: status === 400 ? 'Invalid JSON request payload.' : 'Internal server error.',
        });
      }

      return res
        .status(500)
        .type('html')
        .send(
          renderSafeErrorPage(
            500,
            'Something went wrong',
            'Ayesha Muskan OS encountered an unexpected error handling this request. Please refresh or return to the home view.'
          )
        );
    }
  );

  app.listen(PORT, '0.0.0.0', () => {
    console.info(`[CareerOS Ready] Listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[CareerOS Fatal Startup Error]:', err);
  process.exit(1);
});
