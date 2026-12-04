import { db, safeJsonParse } from './db.ts';
import type { ReadinessDimension, ReadinessReport } from '../src/types/career.ts';

function clampScore(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function computeCareerReadiness(userId: string): ReadinessReport {
  const profile = db
    .prepare(`SELECT * FROM student_profiles WHERE user_id = ?`)
    .get(userId) as Record<string, unknown> | undefined;

  const skills = db
    .prepare(`SELECT * FROM skills WHERE user_id = ?`)
    .all(userId) as Record<string, unknown>[];

  const assessments = db
    .prepare(`SELECT * FROM assessments WHERE user_id = ? ORDER BY created_at DESC`)
    .all(userId) as Record<string, unknown>[];

  const projects = db
    .prepare(`SELECT * FROM projects WHERE user_id = ?`)
    .all(userId) as Record<string, unknown>[];

  const resume = db
    .prepare(`SELECT * FROM resumes WHERE user_id = ?`)
    .get(userId) as Record<string, unknown> | undefined;

  const mockInterviews = db
    .prepare(`SELECT * FROM mock_interviews WHERE user_id = ?`)
    .all(userId) as Record<string, unknown>[];

  // 1. Technical Skills (grounded in Technical/Domain assessments + recorded skill proficiency)
  const techAssessments = assessments.filter(
    (a) => a.category === 'Technical' || a.category === 'Domain'
  );
  const assessedSkills = skills.filter((s) => typeof s.proficiency_level === 'number');
  let technicalScore: number | null = null;
  let technicalEvidence = 'Complete a Technical or Domain assessment to benchmark.';
  if (techAssessments.length > 0 || assessedSkills.length > 0) {
    const avgAssessment =
      techAssessments.length > 0
        ? techAssessments.reduce((acc, a) => acc + Number(a.percentage || 0), 0) /
          techAssessments.length
        : null;
    const avgSkill =
      assessedSkills.length > 0
        ? assessedSkills.reduce((acc, s) => acc + Number(s.proficiency_level || 0), 0) /
          assessedSkills.length
        : null;
    if (avgAssessment !== null && avgSkill !== null) {
      technicalScore = clampScore(avgAssessment * 0.6 + avgSkill * 0.4);
    } else {
      technicalScore = clampScore((avgAssessment ?? avgSkill) || 0);
    }
    technicalEvidence = `${techAssessments.length} assessment(s), ${assessedSkills.length} verified skill(s)`;
  }

  // 2. Practical Projects (grounded in project status, milestone completion, repo/demo URLs)
  let projectScore: number | null = null;
  let projectEvidence = 'Add and progress a build in Project Lab.';
  if (projects.length > 0) {
    const shipped = projects.filter((p) => p.status === 'shipped').length;
    const building = projects.filter((p) => p.status === 'building').length;
    const withRepos = projects.filter((p) => Boolean(p.repo_url)).length;
    const totalMilestones = projects.reduce((acc, p) => {
      const ms = safeJsonParse<{ done: boolean }[]>(p.milestones_json as string, []);
      return acc + ms.length;
    }, 0);
    const doneMilestones = projects.reduce((acc, p) => {
      const ms = safeJsonParse<{ done: boolean }[]>(p.milestones_json as string, []);
      return acc + ms.filter((m) => m.done).length;
    }, 0);
    const milestoneRatio = totalMilestones > 0 ? doneMilestones / totalMilestones : 0;
    projectScore = clampScore(
      Math.min(45, shipped * 25 + building * 12) +
        milestoneRatio * 35 +
        Math.min(20, withRepos * 10)
    );
    projectEvidence = `${shipped} shipped, ${doneMilestones}/${totalMilestones} milestones completed`;
  }

  // 3. Resume Quality (grounded in ATS analysis if run, or resume completeness)
  const atsAnalysis = resume
    ? safeJsonParse<{ atsScore?: number } | null>(resume.ats_analysis_json as string, null)
    : null;
  let resumeScore: number | null = null;
  let resumeEvidence = 'Run ATS Resume Analysis in My Portfolio to score.';
  if (atsAnalysis && typeof atsAnalysis.atsScore === 'number') {
    resumeScore = clampScore(atsAnalysis.atsScore);
    resumeEvidence = `Verified via ATS Audit (${resumeScore}/100)`;
  }

  // 4. Communication (grounded in Communication assessments & HR mock interviews)
  const commAssessments = assessments.filter((a) => a.category === 'Communication');
  const hrInterviews = mockInterviews.filter(
    (m) => m.interview_type === 'HR' && typeof m.score === 'number'
  );
  let commScore: number | null = null;
  let commEvidence = 'Take a Communication assessment or HR mock round.';
  if (commAssessments.length > 0 || hrInterviews.length > 0) {
    const scores = [
      ...commAssessments.map((a) => Number(a.percentage || 0)),
      ...hrInterviews.map((m) => Number(m.score || 0)),
    ];
    commScore = clampScore(scores.reduce((a, b) => a + b, 0) / scores.length);
    commEvidence = `${scores.length} evaluated communication check(s)`;
  }

  // 5. Aptitude (grounded in Aptitude assessments)
  const aptAssessments = assessments.filter((a) => a.category === 'Aptitude');
  let aptScore: number | null = null;
  let aptEvidence = 'Complete a timed Aptitude practice check.';
  if (aptAssessments.length > 0) {
    aptScore = clampScore(
      aptAssessments.reduce((acc, a) => acc + Number(a.percentage || 0), 0) /
        aptAssessments.length
    );
    aptEvidence = `${aptAssessments.length} timed aptitude test(s) recorded`;
  }

  // 6. Interview Preparation (grounded in evaluated mock interviews)
  const scoredMocks = mockInterviews.filter((m) => typeof m.score === 'number');
  let interviewScore: number | null = null;
  let interviewEvidence = 'Complete an AI Mock Interview in Placement Prep.';
  if (scoredMocks.length > 0) {
    const avgMock =
      scoredMocks.reduce((acc, m) => acc + Number(m.score || 0), 0) / scoredMocks.length;
    const volumeBonus = Math.min(15, scoredMocks.length * 5);
    interviewScore = clampScore(avgMock * 0.85 + volumeBonus);
    interviewEvidence = `${scoredMocks.length} scored mock interview(s)`;
  }

  // 7. Professional Identity (grounded in verified profile fields, links, resume & certs)
  let identityScore: number | null = null;
  let identityEvidence = 'Complete profile links and summary.';
  if (profile) {
    let pts = 0;
    if (profile.headline) pts += 20;
    if (profile.bio) pts += 20;
    if (profile.github) pts += 20;
    if (profile.linkedin) pts += 20;
    if (profile.portfolio_url) pts += 10;
    const certs = resume
      ? safeJsonParse<unknown[]>(resume.certifications_json as string, [])
      : [];
    if (certs.length > 0 || (resume && resume.summary)) pts += 10;
    identityScore = clampScore(pts);
    identityEvidence = `${pts}% profile & identity signals complete`;
  }

  const dimensions: ReadinessDimension[] = [
    {
      key: 'technicalSkills',
      label: 'Technical Skills',
      score: technicalScore,
      assessed: technicalScore !== null,
      statusLabel: technicalScore !== null ? 'Assessed' : 'Not yet assessed',
      evidence: technicalEvidence,
    },
    {
      key: 'practicalProjects',
      label: 'Practical Projects',
      score: projectScore,
      assessed: projectScore !== null,
      statusLabel: projectScore !== null ? 'Verified' : 'Not yet assessed',
      evidence: projectEvidence,
    },
    {
      key: 'resumeQuality',
      label: 'Resume Quality',
      score: resumeScore,
      assessed: resumeScore !== null,
      statusLabel: resumeScore !== null ? 'ATS Audited' : 'Not yet assessed',
      evidence: resumeEvidence,
    },
    {
      key: 'communication',
      label: 'Communication',
      score: commScore,
      assessed: commScore !== null,
      statusLabel: commScore !== null ? 'Assessed' : 'Not yet assessed',
      evidence: commEvidence,
    },
    {
      key: 'aptitude',
      label: 'Aptitude',
      score: aptScore,
      assessed: aptScore !== null,
      statusLabel: aptScore !== null ? 'Assessed' : 'Not yet assessed',
      evidence: aptEvidence,
    },
    {
      key: 'interviewPrep',
      label: 'Interview Preparation',
      score: interviewScore,
      assessed: interviewScore !== null,
      statusLabel: interviewScore !== null ? 'Practiced' : 'Not yet assessed',
      evidence: interviewEvidence,
    },
    {
      key: 'professionalIdentity',
      label: 'Professional Identity',
      score: identityScore,
      assessed: identityScore !== null,
      statusLabel: identityScore !== null ? 'Recorded' : 'Not yet assessed',
      evidence: identityEvidence,
    },
  ];

  const assessed = dimensions.filter((d) => d.assessed && d.score !== null);
  const overallScore =
    assessed.length > 0
      ? clampScore(
          assessed.reduce((acc, d) => acc + (d.score ?? 0), 0) / dimensions.length +
            (assessed.reduce((acc, d) => acc + (d.score ?? 0), 0) / assessed.length) * 0.15
        )
      : 0;
  // Wait: let's keep the math 100% transparent & intuitive: weighted/equal mean across all 7 dimensions where unassessed dimensions count as 0 toward overall placement readiness, OR average of assessed?
  // Counting unassessed as 0/100 toward total 700 points is mathematically honest AND prevents inflated 90/100 from 1 easy quiz!
  const transparentOverall = clampScore(
    dimensions.reduce((acc, d) => acc + (d.score ?? 0), 0) / dimensions.length
  );

  const strengths = dimensions
    .filter((d) => d.assessed && (d.score ?? 0) >= 70)
    .map((d) => `${d.label} (${d.score}/100 — ${d.evidence})`);

  const weaknesses = dimensions
    .filter((d) => !d.assessed || (d.score ?? 0) < 60)
    .map((d) =>
      d.assessed
        ? `${d.label} needs improvement (${d.score}/100)`
        : `${d.label} is not yet assessed`
    );

  const recommendedActions: string[] = [];
  if (aptScore === null) {
    recommendedActions.push('Complete a timed Aptitude assessment in Placement Preparation.');
  }
  if (resumeScore === null) {
    recommendedActions.push('Run the ATS Resume Audit in My Portfolio to benchmark your resume.');
  }
  if (commScore === null) {
    recommendedActions.push('Take a Communication assessment or HR mock round.');
  }
  if (interviewScore === null) {
    recommendedActions.push('Complete your first profile-based AI Mock Interview.');
  }
  if (projectScore !== null && projectScore < 75) {
    recommendedActions.push('Complete remaining milestones on an active project and link its GitHub repo.');
  }

  return {
    overallScore: transparentOverall,
    assessedDimensionsCount: assessed.length,
    totalDimensionsCount: dimensions.length,
    dimensions,
    strengths:
      strengths.length > 0
        ? strengths
        : ['Complete your first assessment or project milestone to establish verified strengths.'],
    weaknesses,
    recommendedActions:
      recommendedActions.length > 0
        ? recommendedActions.slice(0, 3)
        : ['Maintain momentum by targeting higher-difficulty projects and mock interview rounds.'],
  };
}

export function recordReadinessSnapshot(userId: string): ReadinessReport {
  const report = computeCareerReadiness(userId);
  const id = `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  db.prepare(
    `INSERT INTO score_history (id, user_id, overall_score, dimensions_json, recorded_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(
    id,
    userId,
    report.overallScore,
    JSON.stringify(report.dimensions),
    new Date().toISOString()
  );
  evaluateAchievements(userId, report);
  return report;
}

export function evaluateAchievements(userId: string, report?: ReadinessReport) {
  const current = report ?? computeCareerReadiness(userId);
  const assessmentsCount = (
    db.prepare(`SELECT COUNT(*) as c FROM assessments WHERE user_id = ?`).get(userId) as {
      c: number;
    }
  ).c;
  const shippedProjects = (
    db
      .prepare(`SELECT COUNT(*) as c FROM projects WHERE user_id = ? AND status = 'shipped'`)
      .get(userId) as { c: number }
  ).c;
  const completedTasks = (
    db
      .prepare(`SELECT COUNT(*) as c FROM roadmap_tasks WHERE user_id = ? AND completed = 1`)
      .get(userId) as { c: number }
  ).c;
  const mockCount = (
    db.prepare(`SELECT COUNT(*) as c FROM mock_interviews WHERE user_id = ? AND score IS NOT NULL`).get(
      userId
    ) as { c: number }
  ).c;

  const candidates: { key: string; title: string; description: string; condition: boolean }[] = [
    {
      key: 'first_assessment',
      title: 'Diagnostic Baseline',
      description: 'Completed your first grounded skill or aptitude assessment.',
      condition: assessmentsCount >= 1,
    },
    {
      key: 'project_shipped',
      title: 'Production Shipper',
      description: 'Moved an engineering project to Shipped status.',
      condition: shippedProjects >= 1,
    },
    {
      key: 'roadmap_momentum',
      title: 'Roadmap Momentum',
      description: 'Completed 3 or more roadmap tasks.',
      condition: completedTasks >= 3,
    },
    {
      key: 'interview_ready',
      title: 'Panel Tested',
      description: 'Completed at least 1 scored AI Mock Interview.',
      condition: mockCount >= 1,
    },
    {
      key: 'readiness_60',
      title: 'Placement Contender',
      description: 'Reached a verified Career Readiness Score of 60 or higher.',
      condition: current.overallScore >= 60,
    },
  ];

  const insertStmt = db.prepare(
    `INSERT OR IGNORE INTO achievements (id, user_id, badge_key, title, description, unlocked_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  const now = new Date().toISOString();
  for (const c of candidates) {
    if (c.condition) {
      insertStmt.run(`ach-${userId}-${c.key}`, userId, c.key, c.title, c.description, now);
    }
  }
}
