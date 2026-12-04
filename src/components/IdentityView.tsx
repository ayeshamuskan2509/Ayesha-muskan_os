import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Loader2,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import type {
  CareerOSWorkspace,
  OpportunityItem,
  ProjectItem,
  ResumeCertification,
  ResumeData,
  ResumeExperience,
  SkillNode,
  StudentProfile,
} from '../types/career';
import { apiAnalyzeResume, apiSaveResume, apiUpdateProfile } from '../lib/api';

interface IdentityViewProps {
  profile: StudentProfile;
  skills: SkillNode[];
  projects: ProjectItem[];
  opportunities: OpportunityItem[];
  resume: ResumeData;
  onWorkspaceUpdate: (ws: CareerOSWorkspace) => void;
}

export const IdentityView: React.FC<IdentityViewProps> = ({
  profile,
  skills,
  projects,
  opportunities,
  resume,
  onWorkspaceUpdate,
}) => {
  const [tab, setTab] = useState<'resume' | 'credentials' | 'portfolio'>('resume');
  const [resumeTitle, setResumeTitle] = useState(resume.title);
  const [resumeSummary, setResumeSummary] = useState(resume.summary);
  const [certs, setCerts] = useState<ResumeCertification[]>(resume.certifications);
  const [experience, setExperience] = useState<ResumeExperience[]>(resume.experience);
  const [targetJd, setTargetJd] = useState('');
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [headlineSuggestion, setHeadlineSuggestion] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newCertName, setNewCertName] = useState('');
  const [newCertIssuer, setNewCertIssuer] = useState('');
  const [newCertYear, setNewCertYear] = useState('2026');

  const [newExpRole, setNewExpRole] = useState('');
  const [newExpOrg, setNewExpOrg] = useState('');
  const [newExpDur, setNewExpDur] = useState('');
  const [newExpHighlight, setNewExpHighlight] = useState('');

  const showcaseProjects = projects.filter(
    (p) => p.status === 'shipped' || p.status === 'building'
  );
  const verifiedEvents = opportunities.filter((o) => o.applied || o.saved);

  const handleSaveResume = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await apiSaveResume({
        title: resumeTitle,
        summary: resumeSummary,
        certifications: certs,
        experience,
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save resume.');
    } finally {
      setSaving(false);
    }
  };

  const handleAnalyzeATS = async () => {
    setAnalyzing(true);
    setError(null);
    try {
      await apiSaveResume({
        title: resumeTitle,
        summary: resumeSummary,
        certifications: certs,
        experience,
      });
      const res = await apiAnalyzeResume(targetJd.trim() || undefined);
      setHeadlineSuggestion(res.headlineSuggestion);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to analyze resume.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCopyMarkdown = () => {
    const lines = [
      `# ${profile.name}`,
      `${profile.headline}`,
      `${profile.degree} ${profile.branch} (${profile.year}, Class of ${profile.graduationYear}) · ${profile.college}`,
      `GitHub: ${profile.github} | LinkedIn: ${profile.linkedin} | Portfolio: ${profile.portfolioUrl}`,
      '',
      '## Professional Summary',
      resumeSummary,
      '',
      '## Technical Skills',
      skills.map((s) => s.name).join(' · '),
      '',
      '## Projects',
      ...showcaseProjects.flatMap((p) => [
        `### ${p.title} (${p.stack.join(', ')})`,
        ...p.resumeBullets.map((b) => `- ${b}`),
      ]),
      ...(experience.length > 0
        ? [
            '',
            '## Experience',
            ...experience.flatMap((e) => [
              `### ${e.role} — ${e.organization} (${e.duration})`,
              ...e.highlights.map((h) => `- ${h}`),
            ]),
          ]
        : []),
      ...(certs.length > 0
        ? [
            '',
            '## Certifications',
            ...certs.map((c) => `- ${c.name} — ${c.issuer} (${c.year})`),
          ]
        : []),
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPortfolioHtml = () => {
    const escapeHtml = (s: string) =>
      s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(profile.name)} — Portfolio</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; max-width: 820px; margin: 48px auto; padding: 0 24px; line-height: 1.6; }
    h1 { font-size: 2rem; margin-bottom: 4px; }
    .meta { color: #475569; font-size: 0.9rem; margin-bottom: 24px; }
    h2 { font-size: 1rem; text-transform: uppercase; letter-spacing: 0.06em; color: #4338ca; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-top: 32px; }
    .card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin-top: 12px; }
  </style>
</head>
<body>
  <h1>${escapeHtml(profile.name)}</h1>
  <div class="meta">${escapeHtml(profile.headline)}<br/>${escapeHtml(profile.degree)} ${escapeHtml(profile.branch)} · ${escapeHtml(profile.college)}</div>
  <p>${escapeHtml(resumeSummary)}</p>
  <h2>Skills</h2>
  <p>${escapeHtml(skills.map((s) => s.name).join(' · '))}</p>
  <h2>Projects</h2>
  ${showcaseProjects
    .map(
      (p) =>
        `<div class="card"><strong>${escapeHtml(p.title)}</strong><div>${escapeHtml(
          p.stack.join(' · ')
        )}</div><p>${escapeHtml(p.summary)}</p></div>`
    )
    .join('')}
  ${
    certs.length > 0
      ? `<h2>Certifications</h2><ul>${certs
          .map(
            (c) =>
              `<li>${escapeHtml(c.name)} — ${escapeHtml(c.issuer)} (${escapeHtml(
                c.year
              )})</li>`
          )
          .join('')}</ul>`
      : ''
  }
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${profile.name.toLowerCase().replace(/\s+/g, '-')}-portfolio.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between no-print">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-indigo-700">
            My Portfolio &amp; Professional Identity
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Resume builder, ATS audit, and portfolio generator
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Grounded strictly in your verified projects, skills, and student-entered credentials — never fabricating qualifications or employment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                Copied Markdown
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Resume
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            Print PDF
          </button>
          <button
            type="button"
            onClick={handleDownloadPortfolioHtml}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export Portfolio HTML
          </button>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit no-print">
        {(
          [
            { id: 'resume', label: 'Resume & ATS Audit' },
            { id: 'credentials', label: 'Experience & Certifications' },
            { id: 'portfolio', label: 'Portfolio Website Preview' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === t.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 no-print">
          {error}
        </div>
      )}

      {tab === 'resume' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Left: Editor & ATS Audit */}
          <div className="lg:col-span-5 space-y-6 no-print">
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-900">
                Resume Narrative &amp; ATS Check
              </h2>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Resume Title
                </label>
                <input
                  type="text"
                  value={resumeTitle}
                  onChange={(e) => setResumeTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Professional Summary
                </label>
                <textarea
                  rows={4}
                  value={resumeSummary}
                  onChange={(e) => setResumeSummary(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Target Job Description (optional for keyword match)
                </label>
                <textarea
                  rows={3}
                  value={targetJd}
                  onChange={(e) => setTargetJd(e.target.value)}
                  placeholder="Paste a real job description to check keyword alignment..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none resize-none"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveResume}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
                >
                  {saving ? 'Saving...' : 'Save Draft'}
                </button>
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={handleAnalyzeATS}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-medium text-white hover:bg-[#3730A3] disabled:opacity-60"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Running ATS Audit...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      Run ATS &amp; LinkedIn Analysis
                    </>
                  )}
                </button>
              </div>
            </div>

            {resume.atsAnalysis && (
              <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="font-semibold text-slate-900">
                    ATS Resume Audit
                  </span>
                  <span className="font-mono text-base font-semibold text-indigo-700 tabular-nums">
                    {resume.atsAnalysis.atsScore} / 100
                  </span>
                </div>

                <div>
                  <span className="font-medium text-[#16A34A]">Matched Keywords: </span>
                  <span className="text-slate-700">
                    {resume.atsAnalysis.matchedKeywords.join(', ') || 'None'}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-[#D97706]">Missing Keywords: </span>
                  <span className="text-slate-700">
                    {resume.atsAnalysis.missingKeywords.join(', ') || 'None'}
                  </span>
                </div>
                <div>
                  <div className="font-medium text-slate-700 mb-1">
                    Section Improvements
                  </div>
                  <ul className="space-y-1 text-slate-600">
                    {resume.atsAnalysis.sectionFeedback.map((f, i) => (
                      <li key={i}>• {f}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-indigo-100 bg-[#EEF2FF]/50 p-3 space-y-2">
                  <div className="font-medium text-indigo-900">
                    Suggested Summary Upgrade
                  </div>
                  <p className="text-slate-700 leading-relaxed">
                    {resume.atsAnalysis.improvedSummary}
                  </p>
                  <button
                    type="button"
                    onClick={() => setResumeSummary(resume.atsAnalysis!.improvedSummary)}
                    className="text-[11px] font-semibold text-[#4338CA] hover:underline"
                  >
                    Use This Summary
                  </button>
                </div>

                {headlineSuggestion && (
                  <div className="rounded-lg border border-slate-200 p-3 space-y-1.5">
                    <div className="font-medium text-slate-800">
                      Suggested LinkedIn Headline
                    </div>
                    <p className="text-slate-700">{headlineSuggestion}</p>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await apiUpdateProfile({
                          headline: headlineSuggestion,
                        });
                        onWorkspaceUpdate(res.workspace);
                      }}
                      className="text-[11px] font-semibold text-[#4338CA] hover:underline"
                    >
                      Apply to Profile Headline
                    </button>
                  </div>
                )}

                {resume.linkedinSuggestions.length > 0 && (
                  <div>
                    <div className="font-medium text-slate-700 mb-1">
                      LinkedIn Profile Improvements
                    </div>
                    <ul className="space-y-1 text-slate-600">
                      {resume.linkedinSuggestions.map((l, i) => (
                        <li key={i}>• {l}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Live Formatted Resume Sheet */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-8 space-y-6">
            <div className="flex items-start gap-5 border-b border-slate-200 pb-6">
              {!avatarBroken ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarBroken(true)}
                  className="h-16 w-16 rounded-xl object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="h-16 w-16 rounded-xl border border-slate-200 bg-slate-100 flex items-center justify-center shrink-0">
                  <User className="h-6 w-6 text-slate-400" />
                </div>
              )}
              <div className="space-y-1">
                <h2 className="text-xl font-semibold text-slate-900">
                  {profile.name}
                </h2>
                <p className="text-sm font-medium text-slate-700">
                  {profile.headline}
                </p>
                <div className="text-xs text-slate-500">
                  {profile.degree} {profile.branch} · {profile.year} · Class of{' '}
                  <span className="font-mono tabular-nums">{profile.graduationYear}</span> ·{' '}
                  {profile.college}
                </div>
                <div className="text-xs font-mono text-slate-500">
                  {profile.github} · {profile.linkedin}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-500">
                Professional Summary
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                {resumeSummary}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-xs font-semibold text-slate-500">
                Technical Skills
              </h3>
              <p className="mt-1.5 text-sm text-slate-800">
                {skills.map((s) => s.name).join(' · ')}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-4">
              <h3 className="text-xs font-semibold text-slate-500">
                Engineering Projects
              </h3>
              {showcaseProjects.map((p) => (
                <div key={p.id} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {p.title}
                    </span>
                    <span className="text-xs text-slate-500">
                      {p.stack.join(' · ')}
                    </span>
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700">
                    {p.resumeBullets.map((b, i) => (
                      <li key={i}>• {b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {experience.length > 0 && (
              <div className="border-t border-slate-100 pt-4 space-y-3">
                <h3 className="text-xs font-semibold text-slate-500">
                  Experience
                </h3>
                {experience.map((exp) => (
                  <div key={exp.id} className="space-y-1">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-semibold text-slate-900">
                        {exp.role} — {exp.organization}
                      </span>
                      <span className="font-mono text-slate-500">{exp.duration}</span>
                    </div>
                    <ul className="text-xs text-slate-700 space-y-0.5">
                      {exp.highlights.map((h, i) => (
                        <li key={i}>• {h}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {certs.length > 0 && (
              <div className="border-t border-slate-100 pt-4 space-y-2">
                <h3 className="text-xs font-semibold text-slate-500">
                  Certifications &amp; Events
                </h3>
                <ul className="space-y-1 text-xs text-slate-700">
                  {certs.map((c) => (
                    <li key={c.id} className="flex justify-between">
                      <span>
                        <span className="font-medium text-slate-900">{c.name}</span> —{' '}
                        {c.issuer}
                      </span>
                      <span className="font-mono text-slate-500">{c.year}</span>
                    </li>
                  ))}
                  {verifiedEvents.map((ev) => (
                    <li key={ev.id} className="flex justify-between">
                      <span>
                        <span className="font-medium text-slate-900">{ev.title}</span> —{' '}
                        {ev.organizer}
                      </span>
                      <span className="font-mono text-slate-500">{ev.deadline}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'credentials' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 items-start">
          {/* Certifications */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Verified Certifications
            </h2>
            <div className="divide-y divide-slate-100">
              {certs.map((c) => (
                <div
                  key={c.id}
                  className="py-2.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-medium text-slate-900">{c.name}</div>
                    <div className="text-slate-500">
                      {c.issuer} · {c.year}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCerts((prev) => prev.filter((x) => x.id !== c.id))}
                    className="text-slate-400 hover:text-red-600"
                    aria-label={`Remove ${c.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 pt-2 border-t border-slate-100">
              <input
                type="text"
                value={newCertName}
                onChange={(e) => setNewCertName(e.target.value)}
                placeholder="Certification name"
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                value={newCertIssuer}
                onChange={(e) => setNewCertIssuer(e.target.value)}
                placeholder="Issuer"
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                value={newCertYear}
                onChange={(e) => setNewCertYear(e.target.value)}
                placeholder="Year"
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-mono"
              />
            </div>
            <div className="flex justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  if (!newCertName.trim() || !newCertIssuer.trim()) return;
                  setCerts((prev) => [
                    ...prev,
                    {
                      id: `cert-${Date.now()}`,
                      name: newCertName.trim(),
                      issuer: newCertIssuer.trim(),
                      year: newCertYear.trim() || '2026',
                    },
                  ]);
                  setNewCertName('');
                  setNewCertIssuer('');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Certification
              </button>
              <button
                type="button"
                onClick={handleSaveResume}
                className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
              >
                Save Credentials
              </button>
            </div>
          </div>

          {/* Experience */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Experience &amp; Campus Leadership
            </h2>
            <div className="divide-y divide-slate-100">
              {experience.map((e) => (
                <div
                  key={e.id}
                  className="py-2.5 flex items-start justify-between text-xs gap-2"
                >
                  <div>
                    <div className="font-medium text-slate-900">
                      {e.role} — {e.organization}
                    </div>
                    <div className="text-slate-500">{e.duration}</div>
                    <div className="text-slate-600 mt-1">
                      {e.highlights.join(' ')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setExperience((prev) => prev.filter((x) => x.id !== e.id))
                    }
                    className="text-slate-400 hover:text-red-600 shrink-0"
                    aria-label={`Remove ${e.role}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={newExpRole}
                  onChange={(e) => setNewExpRole(e.target.value)}
                  placeholder="Role"
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={newExpOrg}
                  onChange={(e) => setNewExpOrg(e.target.value)}
                  placeholder="Organization"
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={newExpDur}
                  onChange={(e) => setNewExpDur(e.target.value)}
                  placeholder="Duration (e.g., May–Jul 2026)"
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                />
              </div>
              <input
                type="text"
                value={newExpHighlight}
                onChange={(e) => setNewExpHighlight(e.target.value)}
                placeholder="Key contribution or deliverable"
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
            </div>

            <div className="flex justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  if (!newExpRole.trim() || !newExpOrg.trim()) return;
                  setExperience((prev) => [
                    ...prev,
                    {
                      id: `exp-${Date.now()}`,
                      role: newExpRole.trim(),
                      organization: newExpOrg.trim(),
                      duration: newExpDur.trim() || '2026',
                      highlights: newExpHighlight.trim()
                        ? [newExpHighlight.trim()]
                        : [],
                    },
                  ]);
                  setNewExpRole('');
                  setNewExpOrg('');
                  setNewExpDur('');
                  setNewExpHighlight('');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Experience
              </button>
              <button
                type="button"
                onClick={handleSaveResume}
                className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
              >
                Save Credentials
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'portfolio' && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-8">
          <div className="border-b border-slate-200 pb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs font-medium text-indigo-700">
                Generated Portfolio Preview
              </div>
              <h2 className="mt-1 text-2xl font-semibold text-slate-900">
                {profile.name}
              </h2>
              <p className="mt-1 text-sm text-slate-600">{profile.headline}</p>
            </div>
            <button
              type="button"
              onClick={handleDownloadPortfolioHtml}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-medium text-white hover:bg-[#3730A3] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Download Static Site (.html)
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {showcaseProjects.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-slate-200 p-5 space-y-2.5"
              >
                <div className="text-xs text-slate-500">
                  {p.difficulty} · {p.stack.join(' · ')}
                </div>
                <div className="text-base font-semibold text-slate-900">
                  {p.title}
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  {p.summary}
                </p>
                <div className="text-xs text-slate-500 font-mono">
                  {p.repoUrl || 'Repository pending'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
