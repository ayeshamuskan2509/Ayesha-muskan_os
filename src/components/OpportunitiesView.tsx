import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import type {
  ApplicationStage,
  CareerOSWorkspace,
  JobApplication,
  OpportunityItem,
  SkillNode,
} from '../types/career';
import {
  apiAddJobApplication,
  apiAddOpportunity,
  apiSearchOpportunities,
  apiUpdateJobStage,
  apiUpdateOpportunity,
} from '../lib/api';

interface OpportunitiesViewProps {
  targetRole: string;
  skills: SkillNode[];
  opportunities: OpportunityItem[];
  jobs: JobApplication[];
  onWorkspaceUpdate: (ws: CareerOSWorkspace) => void;
}

const OPP_TYPES: OpportunityItem['type'][] = [
  'Internship',
  'Entry-Level Job',
  'Graduate Program',
  'Hackathon',
  'Competition',
  'Scholarship',
  'Career Event',
];

const STAGES: ApplicationStage[] = [
  'Target',
  'Preparing',
  'Applied',
  'Interviewing',
  'Offer',
];

export const OpportunitiesView: React.FC<OpportunitiesViewProps> = ({
  targetRole,
  skills,
  opportunities,
  jobs,
  onWorkspaceUpdate,
}) => {
  const [subTab, setSubTab] = useState<'directory' | 'tracker'>('directory');
  const [typeFilter, setTypeFilter] = useState<'All' | OpportunityItem['type']>('All');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [searchText, setSearchText] = useState('');

  // Live Google Search Grounded Discovery
  const [searchCategory, setSearchCategory] = useState('Software Engineering Internships & Hackathons');
  const [searchLocation, setSearchLocation] = useState('India / Remote');
  const [searchingWeb, setSearchingWeb] = useState(false);
  const [webResults, setWebResults] = useState<{
    summary: string;
    verifiedListings: { title: string; uri: string }[];
  } | null>(null);

  const [showAddOpp, setShowAddOpp] = useState(false);
  const [oppTitle, setOppTitle] = useState('');
  const [oppOrg, setOppOrg] = useState('');
  const [oppType, setOppType] = useState<OpportunityItem['type']>('Internship');
  const [oppLoc, setOppLoc] = useState('Remote');
  const [oppRemote, setOppRemote] = useState(true);
  const [oppDeadline, setOppDeadline] = useState('');
  const [oppUrl, setOppUrl] = useState('');

  const [showAddJob, setShowAddJob] = useState(false);
  const [jobRole, setJobRole] = useState('');
  const [jobCompany, setJobCompany] = useState('');
  const [jobLocation, setJobLocation] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [jobSkills, setJobSkills] = useState('');
  const [jobJd, setJobJd] = useState('');

  const [error, setError] = useState<string | null>(null);

  const userSkillSet = new Set(skills.map((s) => s.name.toLowerCase()));

  const filteredOpps = opportunities.filter((o) => {
    const typeOk = typeFilter === 'All' || o.type === typeFilter;
    const remoteOk = !remoteOnly || o.isRemote;
    const q = searchText.trim().toLowerCase();
    const searchOk =
      !q ||
      o.title.toLowerCase().includes(q) ||
      o.organizer.toLowerCase().includes(q) ||
      o.location.toLowerCase().includes(q) ||
      o.recommendedSkills.some((s) => s.toLowerCase().includes(q));
    return typeOk && remoteOk && searchOk;
  });

  const handleSearchWeb = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearchingWeb(true);
    setError(null);
    try {
      const res = await apiSearchOpportunities({
        category: searchCategory,
        location: searchLocation,
      });
      setWebResults(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to search live opportunities.'
      );
    } finally {
      setSearchingWeb(false);
    }
  };

  const handleSaveFromSearch = async (listing: { title: string; uri: string }) => {
    try {
      const res = await apiAddOpportunity({
        title: listing.title,
        organizer: new URL(listing.uri).hostname.replace(/^www\./, ''),
        type: 'Internship',
        location: searchLocation,
        isRemote: searchLocation.toLowerCase().includes('remote'),
        deadline: 'See official listing',
        fitReason: `Discovered via verified web search for ${targetRole}.`,
        recommendedSkills: skills.slice(0, 3).map((s) => s.name),
        url: listing.uri,
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save listing.');
    }
  };

  const handleCreateOpp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiAddOpportunity({
        title: oppTitle.trim(),
        organizer: oppOrg.trim(),
        type: oppType,
        location: oppLoc.trim(),
        isRemote: oppRemote,
        deadline: oppDeadline.trim() || 'See official page',
        fitReason: `Tracked for ${targetRole} preparation.`,
        recommendedSkills: [],
        url: oppUrl.trim(),
      });
      onWorkspaceUpdate(res.workspace);
      setOppTitle('');
      setOppOrg('');
      setOppDeadline('');
      setOppUrl('');
      setShowAddOpp(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save opportunity.');
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiAddJobApplication({
        role: jobRole.trim(),
        company: jobCompany.trim(),
        type: 'Internship',
        location: jobLocation.trim() || 'India / Remote',
        isRemote: jobLocation.toLowerCase().includes('remote'),
        compensation: 'See official posting',
        deadline: '',
        requiredSkills: jobSkills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        jdSummary: jobJd.trim() || 'Student-tracked application.',
        applicationUrl: jobUrl.trim(),
      });
      onWorkspaceUpdate(res.workspace);
      setJobRole('');
      setJobCompany('');
      setJobLocation('');
      setJobUrl('');
      setJobSkills('');
      setJobJd('');
      setShowAddJob(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to track application.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-indigo-700">
            Internship &amp; Opportunity Engine
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Verified opportunities and personal application pipeline
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Search verified real-world programs via Google Search grounding, match them to your skills, and track every application cleanly.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('directory')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === 'directory'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Verified Directory ({opportunities.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('tracker')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === 'tracker'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Applications ({jobs.length})
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {subTab === 'directory' ? (
        <div className="space-y-6">
          {/* Verified Web Search Box */}
          <form
            onSubmit={handleSearchWeb}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
          >
            <div className="text-xs font-semibold text-slate-900">
              Search Verified Live Opportunities (Google Search Grounded)
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={searchCategory}
                onChange={(e) => setSearchCategory(e.target.value)}
                placeholder="e.g., Summer 2027 internships, GSoC, APAC hackathons, scholarships"
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
              />
              <input
                type="text"
                value={searchLocation}
                onChange={(e) => setSearchLocation(e.target.value)}
                placeholder="Location (e.g., India / Remote)"
                className="w-full sm:w-48 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={searchingWeb}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-medium text-white hover:bg-[#3730A3] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {searchingWeb ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Searching...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Search Verified Listings
                  </>
                )}
              </button>
            </div>

            {webResults && (
              <div className="border-t border-slate-100 pt-3 space-y-3">
                <p className="text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">
                  {webResults.summary}
                </p>
                {webResults.verifiedListings.length > 0 && (
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {webResults.verifiedListings.map((item, idx) => (
                      <div
                        key={idx}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <a
                          href={item.uri}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-indigo-700 hover:underline flex items-center gap-1.5 truncate"
                        >
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{item.title}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleSaveFromSearch(item)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                        >
                          <Plus className="h-3 w-3" />
                          Save Listing
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </form>

          {/* Filter & Add Toolbar */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
              {(['All', ...OPP_TYPES] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    typeFilter === t
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remoteOnly}
                  onChange={(e) => setRemoteOnly(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                Remote only
              </label>

              <div className="relative w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Filter by title or skill..."
                  className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowAddOpp((p) => !p)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Opportunity
              </button>
            </div>
          </div>

          {showAddOpp && (
            <form
              onSubmit={handleCreateOpp}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="text-sm font-semibold text-slate-900">
                Add Verified Opportunity Link
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={oppTitle}
                  onChange={(e) => setOppTitle(e.target.value)}
                  placeholder="Program / Job Title"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  value={oppOrg}
                  onChange={(e) => setOppOrg(e.target.value)}
                  placeholder="Organizer / Company"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <select
                  value={oppType}
                  onChange={(e) =>
                    setOppType(e.target.value as OpportunityItem['type'])
                  }
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  {OPP_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={oppLoc}
                  onChange={(e) => setOppLoc(e.target.value)}
                  placeholder="Location"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={oppDeadline}
                  onChange={(e) => setOppDeadline(e.target.value)}
                  placeholder="Deadline"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="url"
                  required
                  value={oppUrl}
                  onChange={(e) => setOppUrl(e.target.value)}
                  placeholder="Official URL (https://...)"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={oppRemote}
                    onChange={(e) => setOppRemote(e.target.checked)}
                  />
                  Remote eligible
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddOpp(false)}
                    className="rounded-lg px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    Save Opportunity
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {filteredOpps.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No opportunities match your active filters.
              </div>
            ) : (
              filteredOpps.map((item) => {
                const matchedCount = item.recommendedSkills.filter((s) =>
                  userSkillSet.has(s.toLowerCase())
                ).length;

                return (
                  <div
                    key={item.id}
                    className="p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="space-y-1 max-w-2xl">
                      <div className="text-xs text-slate-500">
                        {item.type} · {item.organizer} · {item.location}
                        {item.isRemote ? ' (Remote)' : ''} ·{' '}
                        <span className="font-mono tabular-nums">{item.deadline}</span>
                      </div>
                      <h2 className="text-base font-semibold text-slate-900">
                        {item.title}
                      </h2>
                      <p className="text-xs text-slate-600">{item.fitReason}</p>
                      {item.recommendedSkills.length > 0 && (
                        <div className="text-xs text-slate-500 tabular-nums">
                          Skill alignment: {matchedCount}/{item.recommendedSkills.length} in your matrix ({item.recommendedSkills.join(' · ')})
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiUpdateOpportunity(item.id, {
                            saved: !item.saved,
                          });
                          onWorkspaceUpdate(res.workspace);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                          item.saved
                            ? 'border-indigo-200 bg-[#EEF2FF] text-indigo-800'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                        {item.saved ? 'Saved' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiUpdateOpportunity(item.id, {
                            applied: !item.applied,
                          });
                          onWorkspaceUpdate(res.workspace);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                          item.applied
                            ? 'bg-emerald-50 text-[#16A34A] border border-emerald-200'
                            : 'bg-slate-900 text-white hover:bg-slate-800'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                        {item.applied ? 'Applied' : 'Mark Applied'}
                      </button>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        Official Link
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        /* Personal Application Tracker */
        <div className="space-y-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowAddJob((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-medium text-white hover:bg-[#3730A3]"
            >
              <Plus className="h-3.5 w-3.5" />
              Track Real Role Application
            </button>
          </div>

          {showAddJob && (
            <form
              onSubmit={handleCreateJob}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="text-sm font-semibold text-slate-900">
                Add Internship or Job You Found
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <input
                  type="text"
                  required
                  value={jobRole}
                  onChange={(e) => setJobRole(e.target.value)}
                  placeholder="Role Title"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  value={jobCompany}
                  onChange={(e) => setJobCompany(e.target.value)}
                  placeholder="Company Name"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={jobLocation}
                  onChange={(e) => setJobLocation(e.target.value)}
                  placeholder="Location"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="url"
                  value={jobUrl}
                  onChange={(e) => setJobUrl(e.target.value)}
                  placeholder="Job Posting URL"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <input
                type="text"
                value={jobSkills}
                onChange={(e) => setJobSkills(e.target.value)}
                placeholder="Required skills (comma-separated)"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                value={jobJd}
                onChange={(e) => setJobJd(e.target.value)}
                placeholder="Notes or job description highlights..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs resize-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddJob(false)}
                  className="rounded-lg px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                >
                  Save to Pipeline
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            {jobs.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No tracked role applications yet. Add real roles you are targeting or applying to above—we never populate fake companies or fabricated openings.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Role &amp; Company</th>
                    <th className="px-4 py-3 font-medium">Location</th>
                    <th className="px-4 py-3 font-medium">Skills</th>
                    <th className="px-5 py-3 font-medium text-right">Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {jobs.map((j) => (
                    <tr key={j.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{j.role}</div>
                        <div className="text-slate-500">{j.company}</div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">{j.location}</td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {j.requiredSkills.join(' · ') || '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <select
                          value={j.stage}
                          onChange={async (e) => {
                            const res = await apiUpdateJobStage(
                              j.id,
                              e.target.value as ApplicationStage
                            );
                            onWorkspaceUpdate(res.workspace);
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                        >
                          {STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
