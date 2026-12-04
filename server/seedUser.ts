import { db } from './db.ts';
import { recordReadinessSnapshot } from './scoring.ts';

export function seedStudentWorkspace(userId: string, name: string) {
  const now = new Date().toISOString();

  db.prepare(
    `INSERT OR IGNORE INTO student_profiles (
      user_id, name, college, degree, branch, year, graduation_year,
      target_role, weekly_hours, weekly_goal_target, headline, bio,
      github, linkedin, portfolio_url, interests_json, strengths_json,
      preferences_json, experience_summary, short_term_goal, long_term_goal,
      avatar_url, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    userId,
    name,
    'ACE Engineering College, Hyderabad',
    'B.Tech',
    'Computer Science & Engineering',
    '3rd Year',
    '2027',
    'AI Systems & Full-Stack Engineer',
    14,
    5,
    'CS Undergrad building grounded AI workflows & scalable TypeScript systems',
    'Third-year Computer Science student focused on connecting full-stack web engineering with practical LLM tooling and reliable backend architecture.',
    'github.com/student-builder',
    'linkedin.com/in/student-builder',
    'portfolio.example.dev',
    JSON.stringify(['Applied AI Agents', 'Full-Stack Web Systems', 'Developer Tools']),
    JSON.stringify(['TypeScript & React', 'REST API Design', 'Structured Problem Solving']),
    JSON.stringify(['Product Engineering Teams', 'Hands-on Prototyping', 'Hyderabad / Bengaluru / Remote']),
    'Built CampusFlow AI syllabus planner and PulseQueue webhook relay; active GDG campus participant.',
    'Land a Summer 2027 Software / AI Engineering Internship with strong system design proof.',
    'Become a Staff Product & AI Systems Engineer leading developer infrastructure.',
    '/src/assets/images/avatar_student_engineer_1796364472844.jpg',
    now
  );

  // Career recommendations
  const tracks = [
    {
      id: 'track-ai-fullstack',
      title: 'AI Systems & Full-Stack Engineer',
      tagline: 'Build end-to-end web products powered by structured LLM workflows and reliable APIs.',
      fitReason: 'Combines TypeScript/React fluency with high-demand server-side AI orchestration.',
      dayInLife: 'Design streaming API endpoints, craft structured model schemas, build responsive React workspaces, and monitor latency.',
      requiredSkills: ['TypeScript', 'React Architecture', 'Node.js & Express', 'Gemini Structured AI', 'PostgreSQL & Indexing', 'System Design'],
      matchedSkills: ['TypeScript', 'React Architecture'],
      missingSkills: ['PostgreSQL & Indexing', 'System Design'],
      suggestedProjects: ['AI Syllabus & Lab Planner', 'Structured Evaluation Workbench'],
      learningFocus: ['Gemini JSON Schemas', 'Database Indexing', 'API Rate Limiting'],
      industryDemand: 'Strong hiring demand across SaaS and AI-native product teams for 2027 internships.',
      nextSteps: ['Complete Technical Assessment', 'Ship 1 full-stack AI workflow project with tests'],
    },
    {
      id: 'track-backend-cloud',
      title: 'Distributed Backend & Cloud Engineer',
      tagline: 'Design resilient APIs, persistent data pipelines, and fault-tolerant infrastructure.',
      fitReason: 'Matches structured problem-solving strengths for systems reliability roles.',
      dayInLife: 'Profile SQL queries, design idempotent workers, write integration tests, and optimize cloud deployments.',
      requiredSkills: ['TypeScript', 'Node.js & Express', 'PostgreSQL & Indexing', 'System Design', 'DSA & Complexity'],
      matchedSkills: ['TypeScript'],
      missingSkills: ['PostgreSQL & Indexing', 'System Design'],
      suggestedProjects: ['Idempotent Webhook Relay', 'Distributed Job Queue'],
      learningFocus: ['Relational Query Tuning', 'Concurrency & Retries'],
      industryDemand: 'Consistent hiring across fintech, enterprise SaaS, and cloud infrastructure teams.',
      nextSteps: ['Benchmark SQL indexing queries', 'Practice system design trade-offs'],
    },
  ];

  const insertRec = db.prepare(
    `INSERT INTO career_recommendations (id, user_id, track_json, is_active, created_at)
     VALUES (?, ?, ?, ?, ?)`
  );
  tracks.forEach((t, idx) => {
    insertRec.run(`rec-${userId}-${idx}`, userId, JSON.stringify(t), idx === 0 ? 1 : 0, now);
  });

  // Skills (note: proficiency_level starts null for unassessed skills so scores stay grounded!)
  const seedSkills: {
    suffix: string;
    name: string;
    cat: string;
    status: string;
    prof: number | null;
    target: number;
    prio: string;
    hrs: number;
    why: string;
    assessedAt: string | null;
  }[] = [
    {
      suffix: 'ts',
      name: 'TypeScript',
      cat: 'Core',
      status: 'mastered',
      prof: 82,
      target: 85,
      prio: 'Medium',
      hrs: 16,
      why: 'Prevents API contract drift across frontend state and backend services.',
      assessedAt: now,
    },
    {
      suffix: 'react',
      name: 'React Architecture',
      cat: 'Applied',
      status: 'mastered',
      prof: 78,
      target: 80,
      prio: 'Medium',
      hrs: 20,
      why: 'Core UI engineering stack for interactive SaaS applications.',
      assessedAt: now,
    },
    {
      suffix: 'dsa',
      name: 'DSA & Complexity',
      cat: 'Core',
      status: 'in_progress',
      prof: null,
      target: 85,
      prio: 'High',
      hrs: 30,
      why: 'Essential for passing online coding rounds and technical interviews.',
      assessedAt: null,
    },
    {
      suffix: 'gemini',
      name: 'Gemini Structured AI',
      cat: 'Applied',
      status: 'in_progress',
      prof: null,
      target: 80,
      prio: 'High',
      hrs: 14,
      why: 'Powers deterministic JSON schemas, search grounding, and agentic workflows.',
      assessedAt: null,
    },
    {
      suffix: 'pg',
      name: 'PostgreSQL & Indexing',
      cat: 'Tooling',
      status: 'queued',
      prof: null,
      target: 75,
      prio: 'High',
      hrs: 18,
      why: 'Required for normalized relational modeling and low-latency queries.',
      assessedAt: null,
    },
    {
      suffix: 'sys',
      name: 'System Design',
      cat: 'Core',
      status: 'queued',
      prof: null,
      target: 75,
      prio: 'High',
      hrs: 22,
      why: 'Key differentiator during architecture deep-dive interviews.',
      assessedAt: null,
    },
    {
      suffix: 'comm',
      name: 'Technical Storytelling',
      cat: 'Communication',
      status: 'queued',
      prof: null,
      target: 80,
      prio: 'Medium',
      hrs: 8,
      why: 'Enables clear explanation of engineering trade-offs in HR and technical panels.',
      assessedAt: null,
    },
  ];

  const insertSkill = db.prepare(
    `INSERT INTO skills (id, user_id, name, category, status, proficiency_level, target_level, priority, hours_estimate, why_it_matters, assessed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const s of seedSkills) {
    insertSkill.run(
      `sk-${userId}-${s.suffix}`,
      userId,
      s.name,
      s.cat,
      s.status,
      s.prof,
      s.target,
      s.prio,
      s.hrs,
      s.why,
      s.assessedAt
    );
  }

  // Roadmap Plan & Tasks (90-day)
  const roadmapId = `rmp-${userId}-1`;
  db.prepare(
    `INSERT INTO roadmaps (id, user_id, title, target_role, horizon, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    roadmapId,
    userId,
    '90-Day Placement & Engineering Readiness Plan',
    'AI Systems & Full-Stack Engineer',
    '90-day',
    'active',
    now,
    now
  );

  const seedTasks = [
    {
      phase: 'Foundations',
      week: 'Weeks 1–2',
      day: 'Days 1–7',
      type: 'learning',
      title: 'Complete TypeScript Strict Mode & API Contract Patterns',
      outcome: 'Share end-to-end interfaces cleanly across Express endpoints and React views.',
      due: '2026-12-12',
      skills: ['TypeScript'],
      resources: [{ title: 'TypeScript Handbook', format: 'Documentation', url: 'https://www.typescriptlang.org/docs/' }],
      done: 1,
    },
    {
      phase: 'Foundations',
      week: 'Weeks 2–4',
      day: 'Days 8–21',
      type: 'assessment',
      title: 'Take Core DSA & Complexity Diagnostic Baseline',
      outcome: 'Identify array, tree, and graph weak spots through a timed 5-question check.',
      due: '2026-12-20',
      skills: ['DSA & Complexity'],
      resources: [{ title: 'NeetCode Roadmap', format: 'Practice', url: 'https://neetcode.io/roadmap' }],
      done: 0,
    },
    {
      phase: 'Core Depth',
      week: 'Weeks 5–7',
      day: 'Days 29–45',
      type: 'learning',
      title: 'Build Deterministic Gemini JSON Pipelines with Retry Logic',
      outcome: 'Implement validated server-side Gemini endpoints with structured response schemas.',
      due: '2027-01-05',
      skills: ['Gemini Structured AI'],
      resources: [{ title: 'Gemini API Documentation', format: 'Documentation', url: 'https://ai.google.dev/gemini-api/docs' }],
      done: 0,
    },
    {
      phase: 'Core Depth',
      week: 'Weeks 7–9',
      day: 'Days 46–60',
      type: 'learning',
      title: 'Master SQL Indexing, Joins & Schema Normalization',
      outcome: 'Eliminate N+1 queries and benchmark query plans on sample datasets.',
      due: '2027-01-20',
      skills: ['PostgreSQL & Indexing'],
      resources: [{ title: 'PostgreSQL Official Docs', format: 'Documentation', url: 'https://www.postgresql.org/docs/' }],
      done: 0,
    },
    {
      phase: 'Real-World Proof',
      week: 'Weeks 9–11',
      day: 'Days 61–75',
      type: 'project',
      title: 'Ship CampusFlow AI Workflow Capstone with Live Demo',
      outcome: 'Deploy full-stack capstone with GitHub README, architecture notes, and ATS bullets.',
      due: '2027-02-05',
      skills: ['System Design', 'Gemini Structured AI'],
      resources: [],
      done: 0,
    },
    {
      phase: 'Selection Ready',
      week: 'Weeks 12–13',
      day: 'Days 76–90',
      type: 'assessment',
      title: 'Complete ATS Resume Audit + 2 AI Mock Interviews',
      outcome: 'Achieve verified readiness across technical, aptitude, and HR storytelling.',
      due: '2027-02-20',
      skills: ['Technical Storytelling'],
      resources: [],
      done: 0,
    },
  ];

  const insertTask = db.prepare(
    `INSERT INTO roadmap_tasks (
      id, roadmap_id, user_id, phase, week_label, day_label, task_type,
      title, outcome, due_date, linked_skills_json, resources_json,
      completed, completed_at, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  seedTasks.forEach((t, idx) => {
    insertTask.run(
      `rt-${userId}-${idx}`,
      roadmapId,
      userId,
      t.phase,
      t.week,
      t.day,
      t.type,
      t.title,
      t.outcome,
      t.due,
      JSON.stringify(t.skills),
      JSON.stringify(t.resources),
      t.done,
      t.done ? now : null,
      idx
    );
  });

  // Verified Learning Hub Resources (real official links only)
  const seedResources = [
    {
      title: 'TypeScript Official Handbook',
      skill: 'TypeScript',
      level: 'Beginner',
      format: 'Documentation',
      url: 'https://www.typescriptlang.org/docs/handbook/intro.html',
      hrs: 6,
      status: 'completed',
    },
    {
      title: 'React Official Interactive Learn Guide',
      skill: 'React Architecture',
      level: 'Beginner',
      format: 'Documentation',
      url: 'https://react.dev/learn',
      hrs: 8,
      status: 'completed',
    },
    {
      title: 'Google Gemini API Developer Docs',
      skill: 'Gemini Structured AI',
      level: 'Intermediate',
      format: 'Documentation',
      url: 'https://ai.google.dev/gemini-api/docs',
      hrs: 5,
      status: 'in_progress',
    },
    {
      title: 'NeetCode DSA Pattern Practice Roadmap',
      skill: 'DSA & Complexity',
      level: 'Intermediate',
      format: 'Practice',
      url: 'https://neetcode.io/roadmap',
      hrs: 25,
      status: 'in_progress',
    },
    {
      title: 'Harvard CS50x — Computer Science Foundations',
      skill: 'DSA & Complexity',
      level: 'Beginner',
      format: 'Course',
      url: 'https://cs50.harvard.edu/x/',
      hrs: 30,
      status: 'not_started',
    },
    {
      title: 'PostgreSQL Official Documentation & Indexing Guide',
      skill: 'PostgreSQL & Indexing',
      level: 'Intermediate',
      format: 'Documentation',
      url: 'https://www.postgresql.org/docs/current/indexes.html',
      hrs: 10,
      status: 'not_started',
    },
    {
      title: 'Google Cloud Skills Boost — Generative AI Paths',
      skill: 'System Design',
      level: 'Advanced',
      format: 'Certification',
      url: 'https://www.cloudskillsboost.google/',
      hrs: 14,
      status: 'not_started',
    },
  ];

  const insertRes = db.prepare(
    `INSERT INTO learning_progress (id, user_id, title, skill_name, level, format, url, estimated_hours, status, notes, verified_source, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '', 1, ?)`
  );
  seedResources.forEach((r, idx) => {
    insertRes.run(
      `lr-${userId}-${idx}`,
      userId,
      r.title,
      r.skill,
      r.level,
      r.format,
      r.url,
      r.hrs,
      r.status,
      now
    );
  });

  // Seed Projects
  const seedProjects = [
    {
      id: `proj-${userId}-1`,
      title: 'CampusFlow — AI Lab & Syllabus Copilot',
      difficulty: 'Intermediate',
      summary: 'Converts messy university PDF syllabi and lab schedules into structured weekly study sprints.',
      problem: 'Engineering students spend hours reconciling scattered PDF circulars, lab rubrics, and exam timetables.',
      arch: 'React workspace backed by Express API and Gemini structured-output extractor normalizing syllabus text into calendar milestones.',
      objectives: ['Design strict JSON extraction schemas', 'Build persistent milestone tracking UI'],
      criteria: ['Schema validation handles malformed inputs', 'End-to-end sprint generation under 3s'],
      stack: ['TypeScript', 'React', 'Express', 'Gemini API'],
      skills: ['TypeScript', 'Gemini Structured AI'],
      milestones: [
        { id: 'pm-1', label: 'Define structured syllabus JSON schema', done: true },
        { id: 'pm-2', label: 'Build weekly sprint breakdown view', done: true },
        { id: 'pm-3', label: 'Add calendar export & deploy live demo', done: false },
      ],
      status: 'building',
      image: '/src/assets/images/showcase_ai_copilot_1796364473914.jpg',
      repo: 'https://github.com/student-builder/campusflow-ai',
      demo: '',
      bullets: [
        'Engineered an AI syllabus parser using Express and Gemini structured schemas to structure semester study sprints.',
        'Built a typed React workspace with milestone tracking and validation.',
      ],
    },
    {
      id: `proj-${userId}-2`,
      title: 'PulseQueue — Distributed Webhook Relay',
      difficulty: 'Advanced',
      summary: 'Fault-tolerant webhook ingestion and retry scheduler with exponential backoff and dead-letter inspection.',
      problem: 'Burst traffic causes downstream webhook handlers to drop critical events during transient outages.',
      arch: 'Decouples HTTP ingestion from worker delivery using persistent SQLite/PostgreSQL job states and deterministic backoff.',
      objectives: ['Implement idempotent event ingestion', 'Build exponential backoff retry loop'],
      criteria: ['Zero dropped payloads under simulated retry failures', 'Replay endpoint restores dead-letter events'],
      stack: ['Node.js', 'TypeScript', 'SQL', 'REST API'],
      skills: ['PostgreSQL & Indexing', 'System Design'],
      milestones: [
        { id: 'pm-4', label: 'Design idempotent ingestion endpoint', done: true },
        { id: 'pm-5', label: 'Implement exponential backoff worker loop', done: true },
        { id: 'pm-6', label: 'Build delivery inspection table & replay action', done: true },
      ],
      status: 'shipped',
      image: '/src/assets/images/showcase_distributed_systems_1796364473219.jpg',
      repo: 'https://github.com/student-builder/pulsequeue',
      demo: '',
      bullets: [
        'Built a fault-tolerant webhook relay in TypeScript with persistent retry queues and dead-letter replay.',
        'Implemented HMAC payload verification and exponential backoff scheduling.',
      ],
    },
  ];

  const insertProj = db.prepare(
    `INSERT INTO projects (
      id, user_id, title, difficulty, summary, problem_statement, architecture_notes,
      learning_objectives_json, evaluation_criteria_json, stack_json, linked_skills_json,
      milestones_json, status, image_url, repo_url, demo_url, resume_bullets_json, ai_review_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`
  );
  for (const p of seedProjects) {
    insertProj.run(
      p.id,
      userId,
      p.title,
      p.difficulty,
      p.summary,
      p.problem,
      p.arch,
      JSON.stringify(p.objectives),
      JSON.stringify(p.criteria),
      JSON.stringify(p.stack),
      JSON.stringify(p.skills),
      JSON.stringify(p.milestones),
      p.status,
      p.image,
      p.repo,
      p.demo,
      JSON.stringify(p.bullets),
      now
    );
  }

  // Resume (cleanly separated from ATS score until run!)
  db.prepare(
    `INSERT INTO resumes (
      id, user_id, title, summary, certifications_json, experience_json,
      ats_analysis_json, linkedin_suggestions_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, NULL, '[]', ?)`
  ).run(
    `res-${userId}`,
    userId,
    `${name} — Software & AI Engineering Resume`,
    'Computer Science undergraduate focused on full-stack TypeScript applications, relational databases, and reliable Gemini AI workflows.',
    JSON.stringify([
      {
        id: 'cert-1',
        name: 'Build with AI Participant — Hyderabad',
        issuer: 'Google Developer Groups',
        year: '2026',
      },
    ]),
    JSON.stringify([
      {
        id: 'exp-1',
        role: 'Student Developer & Builder',
        organization: 'Campus Tech Club',
        duration: '2025 – Present',
        highlights: [
          'Collaborated with peers to build full-stack web tools and host TypeScript workshops.',
        ],
      },
    ]),
    now
  );

  // Verified real student opportunities (no fabricated salaries or fake companies!)
  const seedOpps = [
    {
      title: 'Google for Developers — Build with AI Hackathon',
      org: 'GDG & ACE Engineering College, Hyderabad',
      type: 'Hackathon',
      loc: 'Hyderabad',
      remote: 0,
      deadline: 'Dec 04, 2026',
      fit: 'Direct match for shipping an applied Gemini CareerOS prototype with live demo proof.',
      skills: ['Gemini Structured AI', 'TypeScript', 'React Architecture'],
      url: 'https://gdg.community.dev/',
      saved: 1,
      applied: 1,
    },
    {
      title: 'Google Summer of Code (GSoC)',
      org: 'Google Open Source',
      type: 'Internship',
      loc: 'Global Remote',
      remote: 1,
      deadline: 'Annual Spring Cycle',
      fit: 'Prestigious mentored open-source engineering program building real production code.',
      skills: ['TypeScript', 'System Design', 'Technical Storytelling'],
      url: 'https://summerofcode.withgoogle.com/',
      saved: 1,
      applied: 0,
    },
    {
      title: 'GDG on Campus Solution Challenge',
      org: 'Google Developer Groups on Campus',
      type: 'Competition',
      loc: 'Global / Hybrid',
      remote: 1,
      deadline: 'Spring 2027',
      fit: 'Ideal venue to scale CampusFlow into a multi-campus deployed product.',
      skills: ['Gemini Structured AI', 'React Architecture'],
      url: 'https://developers.google.com/community/gdsc-solution-challenge',
      saved: 0,
      applied: 0,
    },
    {
      title: 'MLH Fellowship — Software Engineering Track',
      org: 'Major League Hacking',
      type: 'Internship',
      loc: 'Remote',
      remote: 1,
      deadline: 'Rolling Admissions',
      fit: '12-week collaborative open-source engineering fellowship strengthening real team PR workflows.',
      skills: ['TypeScript', 'React Architecture', 'DSA & Complexity'],
      url: 'https://fellowship.mlh.io/',
      saved: 0,
      applied: 0,
    },
    {
      title: 'Smart India Hackathon (SIH)',
      org: 'Ministry of Education Innovation Cell',
      type: 'Hackathon',
      loc: 'India',
      remote: 0,
      deadline: 'Annual National Cycle',
      fit: 'National-scale engineering problem solving across software & AI tracks.',
      skills: ['System Design', 'PostgreSQL & Indexing'],
      url: 'https://www.sih.gov.in/',
      saved: 0,
      applied: 0,
    },
    {
      title: 'Google Generation Scholarship (APAC)',
      org: 'Google Education',
      type: 'Scholarship',
      loc: 'Asia-Pacific',
      remote: 1,
      deadline: 'Annual Cycle',
      fit: 'Supports computer science undergraduates demonstrating technical leadership.',
      skills: ['Technical Storytelling'],
      url: 'https://buildyourfuture.withgoogle.com/scholarships',
      saved: 0,
      applied: 0,
    },
  ];

  const insertOpp = db.prepare(
    `INSERT INTO opportunities (
      id, user_id, title, organizer, type, location, is_remote, deadline,
      fit_reason, recommended_skills_json, url, source_verified, saved, applied, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, '', ?)`
  );
  seedOpps.forEach((o, idx) => {
    insertOpp.run(
      `opp-${userId}-${idx}`,
      userId,
      o.title,
      o.org,
      o.type,
      o.loc,
      o.remote,
      o.deadline,
      o.fit,
      JSON.stringify(o.skills),
      o.url,
      o.saved,
      o.applied,
      now
    );
  });

  // Initial Mentor welcome message
  db.prepare(
    `INSERT INTO mentor_messages (id, user_id, role, content, actions_json, created_at)
     VALUES (?, ?, 'agent', ?, '[]', ?)`
  ).run(
    `mmsg-${userId}-0`,
    userId,
    `Welcome to CareerOS, ${name}. I read your live profile, skill assessments, roadmap progress, projects, and target applications. Ask me what to prioritize next, ask me to explain a technical concept, or ask me to add a task or project directly to your workspace.`,
    now
  );

  // Log initial activity & record baseline readiness snapshot
  db.prepare(
    `INSERT INTO activity_logs (id, user_id, module, action, detail, xp_earned, created_at)
     VALUES (?, ?, 'System', 'Workspace Initialized', 'Configured initial CareerOS profile and 90-day roadmap baseline.', 25, ?)`
  ).run(`act-${userId}-init`, userId, now);

  recordReadinessSnapshot(userId);
}
