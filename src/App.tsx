import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  Compass,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  UserCheck,
  UserCircle,
  X,
} from 'lucide-react';
import {
  applyTheme,
  getInitialTheme,
  type ThemeMode,
} from './lib/theme';
import { moduleFromPathname, pathnameForModule } from './lib/routes';
import type {
  AgentMessage,
  CareerOSWorkspace,
  ModuleId,
} from './types/career';
import {
  apiHealth,
  apiLogout,
  setAuthToken,
  type AuthSessionResponse,
} from './lib/api';
import { AuthGate } from './components/AuthGate';
import { DashboardView } from './components/DashboardView';
import { ProfileView } from './components/ProfileView';
import { DiscoverView } from './components/DiscoverView';
import { AssessmentView } from './components/AssessmentView';
import { RoadmapView } from './components/RoadmapView';
import { LearnView } from './components/LearnView';
import { BuildView } from './components/BuildView';
import { IdentityView } from './components/IdentityView';
import { OpportunitiesView } from './components/OpportunitiesView';
import { PlacementView } from './components/PlacementView';
import { AgentView } from './components/AgentView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsView } from './components/SettingsView';
import { WorkspaceSkeleton } from './components/Skeleton';

interface NavItem {
  id: ModuleId;
  label: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', keywords: 'home overview focus tasks', icon: LayoutDashboard },
  { id: 'profile', label: 'My Career Profile', keywords: 'bio degree branch links', icon: UserCircle },
  { id: 'discover', label: 'Career Discovery', keywords: 'explore tracks paths match', icon: Compass },
  { id: 'assessment', label: 'Skill Assessment', keywords: 'quiz test gap score', icon: ClipboardCheck },
  { id: 'roadmap', label: 'My Roadmap', keywords: 'milestones 30 60 90 day plan', icon: Map },
  { id: 'learn', label: 'Learning Hub', keywords: 'courses docs tutorials study', icon: BookOpen },
  { id: 'build', label: 'Project Lab', keywords: 'projects portfolio code repo', icon: FolderGit2 },
  { id: 'portfolio', label: 'My Portfolio', keywords: 'resume ats identity export', icon: UserCheck },
  { id: 'opportunities', label: 'Opportunities', keywords: 'internships jobs hackathons events', icon: CalendarDays },
  { id: 'placement', label: 'Placement Preparation', keywords: 'interview hr aptitude mock', icon: Award },
  { id: 'mentor', label: 'AI Career Mentor', keywords: 'agent coach assistant', icon: Bot },
  { id: 'analytics', label: 'Progress & Analytics', keywords: 'charts xp badges streak usage', icon: BarChart3 },
  { id: 'settings', label: 'Settings', keywords: 'theme password export reset health', icon: Settings },
];

interface SearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  module: ModuleId;
  matchText: string;
}

export default function App() {
  const [workspace, setWorkspace] = useState<CareerOSWorkspace | null>(null);
  const [mentorMessages, setMentorMessages] = useState<AgentMessage[]>([]);
  const [activeModule, setActiveModule] = useState<ModuleId>(() =>
    typeof window !== 'undefined'
      ? moduleFromPathname(window.location.pathname)
      : 'dashboard'
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mentorDrawerOpen, setMentorDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);
  const [geminiConfigured, setGeminiConfigured] = useState(true);
  const [isNavigating, setIsNavigating] = useState(false);
  const [activeSearchIdx, setActiveSearchIdx] = useState(0);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const notificationsRef = useRef<HTMLDivElement | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    apiHealth()
      .then((res) => setGeminiConfigured(Boolean(res.geminiConfigured)))
      .catch(() => setGeminiConfigured(false));
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setActiveModule(moduleFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        setNotificationsOpen(false);
        setProfileMenuOpen(false);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setProfileMenuOpen(false);
        setMentorDrawerOpen(false);
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setActiveSearchIdx(0);
      setTimeout(() => searchInputRef.current?.focus(), 20);
    } else {
      setSearchQuery('');
    }
  }, [searchOpen]);

  useEffect(() => {
    setActiveSearchIdx(0);
  }, [searchQuery]);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (
        notificationsOpen &&
        notificationsRef.current &&
        target &&
        !notificationsRef.current.contains(target)
      ) {
        setNotificationsOpen(false);
      }
      if (
        profileMenuOpen &&
        profileMenuRef.current &&
        target &&
        !profileMenuRef.current.contains(target)
      ) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [notificationsOpen, profileMenuOpen]);

  const navigateTo = (module: ModuleId) => {
    setActiveModule(module);
    setMobileNavOpen(false);
    setSearchOpen(false);
    setNotificationsOpen(false);
    setProfileMenuOpen(false);
    const nextPath = pathnameForModule(module);
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({ module }, '', nextPath);
    }
    setIsNavigating(true);
    setTimeout(() => setIsNavigating(false), 90);
  };

  const handleSetTheme = (mode: ThemeMode) => {
    applyTheme(mode);
    setThemeState(mode);
  };

  const handleToggleTheme = () => {
    handleSetTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => {
      setToastText((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleAuthenticated = (session: AuthSessionResponse) => {
    setAuthToken(session.token);
    setWorkspace(session.workspace);
    setMentorMessages(session.mentorMessages);
    const requested =
      typeof window !== 'undefined'
        ? moduleFromPathname(window.location.pathname)
        : 'dashboard';
    setActiveModule(requested);
  };

  const handleSignOut = async () => {
    await apiLogout();
    setWorkspace(null);
    setMentorMessages([]);
    setMentorDrawerOpen(false);
    setMobileNavOpen(false);
    setProfileMenuOpen(false);
  };

  const handleWorkspaceUpdate = (
    nextWorkspace: CareerOSWorkspace,
    toast?: string
  ) => {
    setWorkspace(nextWorkspace);
    if (toast) showToast(toast);
  };

  const searchResults = useMemo<SearchResultItem[]>(() => {
    if (!workspace) return [];
    const q = searchQuery.trim().toLowerCase();
    const items: SearchResultItem[] = [
      ...NAV_ITEMS.map((nav) => ({
        id: `nav-${nav.id}`,
        title: nav.label,
        subtitle: 'Workspace Section',
        module: nav.id,
        matchText: `${nav.label} ${nav.keywords}`.toLowerCase(),
      })),
      ...workspace.roadmapTasks.map((t) => ({
        id: `task-${t.id}`,
        title: t.title,
        subtitle: `Roadmap · ${t.weekLabel}`,
        module: 'roadmap' as ModuleId,
        matchText: `${t.title} ${t.outcome} ${t.phase}`.toLowerCase(),
      })),
      ...workspace.skills.map((s) => ({
        id: `skill-${s.id}`,
        title: s.name,
        subtitle: `Skill · ${s.category} (${s.priority})`,
        module: 'assessment' as ModuleId,
        matchText: `${s.name} ${s.category} ${s.whyItMatters}`.toLowerCase(),
      })),
      ...workspace.projects.map((p) => ({
        id: `proj-${p.id}`,
        title: p.title,
        subtitle: `Project Lab · ${p.status}`,
        module: 'build' as ModuleId,
        matchText: `${p.title} ${p.summary} ${p.stack.join(' ')}`.toLowerCase(),
      })),
      ...workspace.opportunities.map((o) => ({
        id: `opp-${o.id}`,
        title: o.title,
        subtitle: `Opportunity · ${o.organizer}`,
        module: 'opportunities' as ModuleId,
        matchText: `${o.title} ${o.organizer} ${o.type}`.toLowerCase(),
      })),
    ];

    if (!q) return items.slice(0, 8);
    return items.filter((it) => it.matchText.includes(q)).slice(0, 10);
  }, [workspace, searchQuery]);

  const notifications = useMemo(() => {
    if (!workspace) return [];
    const items: { id: string; title: string; detail: string; module: ModuleId }[] = [];

    const unassessed = workspace.readiness.dimensions.filter((d) => !d.assessed);
    if (unassessed.length > 0) {
      items.push({
        id: 'notif-unassessed',
        title: `${unassessed.length} readiness dimension(s) unassessed`,
        detail: `Benchmark ${unassessed[0].label} to update your Readiness Score.`,
        module: unassessed[0].key === 'resumeQuality' ? 'portfolio' : 'assessment',
      });
    }

    const nextPending = workspace.roadmapTasks.find((t) => !t.completed);
    if (nextPending) {
      items.push({
        id: `notif-task-${nextPending.id}`,
        title: `Upcoming: ${nextPending.title}`,
        detail: `${nextPending.weekLabel} · Due ${nextPending.dueDate}`,
        module: 'roadmap',
      });
    }

    const savedOpp = workspace.opportunities.find((o) => o.saved && !o.applied);
    if (savedOpp) {
      items.push({
        id: `notif-opp-${savedOpp.id}`,
        title: `Saved opportunity: ${savedOpp.title}`,
        detail: `${savedOpp.organizer} · Deadline ${savedOpp.deadline}`,
        module: 'opportunities',
      });
    }

    return items;
  }, [workspace]);

  if (!workspace) {
    return (
      <AuthGate
        onAuthenticated={handleAuthenticated}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        geminiConfigured={geminiConfigured}
      />
    );
  }

  const activeNav =
    NAV_ITEMS.find((item) => item.id === activeModule) ?? NAV_ITEMS[0];
  const completedTasks = workspace.roadmapTasks.filter((t) => t.completed).length;
  const initials = workspace.profile.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'AM';

  return (
    <div className="min-h-screen bg-[#F6F7FB] text-[#0F172A] flex">
      {/* Desktop Left Sidebar */}
      <aside
        aria-label="Primary workspace navigation"
        className="hidden lg:flex lg:w-[260px] lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white no-print"
      >
        <div className="flex h-16 items-center justify-between px-6 border-b border-slate-200">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="font-display text-base font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
          >
            Ayesha Muskan OS
          </button>
          <span className="font-mono text-xs font-semibold text-[#4338CA] tabular-nums">
            {workspace.readiness.overallScore}/100
          </span>
        </div>

        <div className="px-5 py-4 border-b border-slate-100">
          <div className="text-xs font-semibold text-slate-900 truncate">
            {workspace.profile.name}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 truncate">
            {workspace.profile.targetRole}
          </div>
          <div className="mt-2 text-[11px] font-mono text-slate-500 tabular-nums">
            {completedTasks}/{workspace.roadmapTasks.length} tasks ·{' '}
            {workspace.totalXp} XP
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors ${
                  isActive
                    ? 'bg-[#0F172A] text-white'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="text-xs font-medium truncate whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 px-4 py-3 flex items-center justify-between text-xs text-slate-500">
          <span className="truncate max-w-[140px]">
            {workspace.user.isDemo ? 'Demo Sandbox' : workspace.user.email}
          </span>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Collapsible Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-slate-900/35"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white border-r border-slate-200">
            <div className="flex h-16 items-center justify-between px-5 border-b border-slate-200">
              <span className="font-display text-base font-bold text-slate-900">
                Ayesha Muskan OS
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left ${
                      isActive
                        ? 'bg-[#0F172A] text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="text-xs font-medium whitespace-nowrap">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-200 p-4 flex items-center justify-between text-xs">
              <span className="text-slate-500 truncate">
                {workspace.user.name}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-900"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col lg:pl-[260px] min-w-0 pb-16 lg:pb-0">
        {/* Top Bar: Page Title / Breadcrumb, Search, Notifications, Theme Toggle, Profile Controls */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur-xs px-4 sm:px-8 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              title="Open navigation menu"
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 shrink-0"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm truncate">
              <span className="hidden sm:inline font-medium text-slate-400 whitespace-nowrap shrink-0">
                CareerOS
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate whitespace-nowrap">
                {activeNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            {/* Search Trigger */}
            <button
              type="button"
              onClick={() => {
                setSearchOpen(true);
                setNotificationsOpen(false);
                setProfileMenuOpen(false);
              }}
              aria-label="Search workspace (Ctrl+K)"
              title="Search workspace (Ctrl+K)"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 sm:px-3 py-2 text-xs text-slate-600 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Search...</span>
              <kbd className="hidden lg:inline font-mono text-[10px] text-slate-400">
                ⌘K
              </kbd>
            </button>

            {/* Notifications Popover Trigger */}
            <div className="relative" ref={notificationsRef}>
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((prev) => !prev);
                  setProfileMenuOpen(false);
                }}
                aria-label={`Notifications (${notifications.length})`}
                aria-expanded={notificationsOpen}
                aria-haspopup="true"
                title="Notifications"
                className="relative inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {notifications.length > 0 && (
                  <span className="sr-only">{notifications.length} items</span>
                )}
                {notifications.length > 0 && (
                  <span
                    aria-hidden="true"
                    className="ml-1 font-mono text-[10px] font-semibold text-[#4338CA] tabular-nums"
                  >
                    {notifications.length}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div
                  role="dialog"
                  aria-label="Workspace notifications"
                  className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl border border-slate-200 bg-white p-3 shadow-lg z-40 space-y-2"
                >
                  <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-100">
                    <span className="text-xs font-semibold text-slate-900">
                      Actionable Updates
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      {notifications.length}
                    </span>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="p-2 text-xs text-slate-500">
                      You are all caught up with your milestones and assessments.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => navigateTo(n.module)}
                          className="w-full text-left px-2 py-2 rounded-lg hover:bg-slate-50 space-y-0.5"
                        >
                          <div className="text-xs font-medium text-slate-900">
                            {n.title}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {n.detail}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              )}
            </button>

            {/* User Profile Controls */}
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((prev) => !prev);
                  setNotificationsOpen(false);
                }}
                aria-label="User profile menu"
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#4338CA] text-[11px] font-semibold text-white">
                  {initials}
                </span>
                <span className="hidden sm:inline max-w-[110px] truncate">
                  {workspace.profile.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  aria-label="Profile options"
                  className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg z-40"
                >
                  <div className="px-3 py-2 border-b border-slate-100 mb-1">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {workspace.profile.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {workspace.user.email}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigateTo('profile')}
                    className="w-full text-left rounded-lg px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
                  >
                    My Career Profile
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigateTo('analytics')}
                    className="w-full text-left rounded-lg px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
                  >
                    Progress &amp; Analytics
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigateTo('settings')}
                    className="w-full text-left rounded-lg px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
                  >
                    Settings &amp; Theme
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setMentorDrawerOpen(true);
                    }}
                    className="w-full text-left rounded-lg px-3 py-2 text-xs text-[#4338CA] font-medium hover:bg-slate-50"
                  >
                    Ask AI Career Mentor
                  </button>
                  <div className="border-t border-slate-100 mt-1 pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="w-full text-left rounded-lg px-3 py-2 text-xs text-red-600 hover:bg-red-50"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8 lg:px-10">
          <div className="mx-auto max-w-[1160px]">
            {isNavigating ? (
              <WorkspaceSkeleton />
            ) : (
              <>
                {activeModule === 'dashboard' && (
                  <DashboardView
                    workspace={workspace}
                    geminiConfigured={geminiConfigured}
                    onNavigate={navigateTo}
                    onWorkspaceUpdate={handleWorkspaceUpdate}
                  />
                )}

                {activeModule === 'profile' && (
                  <ProfileView
                    profile={workspace.profile}
                    weeklyGoalTarget={workspace.weeklyGoalTarget}
                    onWorkspaceUpdate={(ws) =>
                      handleWorkspaceUpdate(ws, 'Career profile updated')
                    }
                  />
                )}

                {activeModule === 'discover' && (
                  <DiscoverView
                    profile={workspace.profile}
                    skills={workspace.skills}
                    tracks={workspace.discoverTracks}
                    onWorkspaceUpdate={(ws) =>
                      handleWorkspaceUpdate(ws, 'Career discovery updated')
                    }
                    onNavigate={navigateTo}
                  />
                )}

                {activeModule === 'assessment' && (
                  <AssessmentView
                    targetRole={workspace.profile.targetRole}
                    skills={workspace.skills}
                    assessments={workspace.assessments}
                    onWorkspaceUpdate={(ws) =>
                      handleWorkspaceUpdate(ws, 'Skill & assessment records updated')
                    }
                  />
                )}

                {activeModule === 'roadmap' && (
                  <RoadmapView
                    targetRole={workspace.profile.targetRole}
                    plan={workspace.roadmapPlan}
                    tasks={workspace.roadmapTasks}
                    onWorkspaceUpdate={(ws) => handleWorkspaceUpdate(ws)}
                  />
                )}

                {activeModule === 'learn' && (
                  <LearnView
                    targetRole={workspace.profile.targetRole}
                    skills={workspace.skills}
                    resources={workspace.learningResources}
                    onWorkspaceUpdate={(ws) => handleWorkspaceUpdate(ws)}
                  />
                )}

                {activeModule === 'build' && (
                  <BuildView
                    targetRole={workspace.profile.targetRole}
                    projects={workspace.projects}
                    onWorkspaceUpdate={(ws) => handleWorkspaceUpdate(ws)}
                  />
                )}

                {activeModule === 'portfolio' && (
                  <IdentityView
                    profile={workspace.profile}
                    skills={workspace.skills}
                    projects={workspace.projects}
                    opportunities={workspace.opportunities}
                    resume={workspace.resume}
                    onWorkspaceUpdate={(ws) => handleWorkspaceUpdate(ws)}
                  />
                )}

                {activeModule === 'opportunities' && (
                  <OpportunitiesView
                    targetRole={workspace.profile.targetRole}
                    skills={workspace.skills}
                    opportunities={workspace.opportunities}
                    jobs={workspace.jobs}
                    onWorkspaceUpdate={(ws) => handleWorkspaceUpdate(ws)}
                  />
                )}

                {activeModule === 'placement' && (
                  <PlacementView
                    workspace={workspace}
                    onWorkspaceUpdate={(ws) => handleWorkspaceUpdate(ws)}
                  />
                )}

                {activeModule === 'mentor' && (
                  <AgentView
                    workspace={workspace}
                    messages={mentorMessages}
                    activeModule={activeModule}
                    geminiConfigured={geminiConfigured}
                    onMessagesUpdate={setMentorMessages}
                    onActionApplied={(ws, msgs, label) => {
                      setWorkspace(ws);
                      setMentorMessages(msgs);
                      showToast(`Applied: ${label}`);
                    }}
                  />
                )}

                {activeModule === 'analytics' && (
                  <AnalyticsView
                    workspace={workspace}
                    onNavigate={navigateTo}
                  />
                )}

                {activeModule === 'settings' && (
                  <SettingsView
                    user={workspace.user}
                    theme={theme}
                    onSetTheme={handleSetTheme}
                    onWorkspaceReset={(ws, msgs) => {
                      setWorkspace(ws);
                      setMentorMessages(msgs);
                    }}
                    onNotify={showToast}
                  />
                )}
              </>
            )}
          </div>
        </main>
      </div>

      {/* Mobile Compact Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 inset-x-0 z-30 lg:hidden border-t border-slate-200 bg-white/95 backdrop-blur-xs grid grid-cols-5 no-print"
      >
        {[
          { id: 'dashboard' as ModuleId, label: 'Home', icon: LayoutDashboard },
          { id: 'roadmap' as ModuleId, label: 'Roadmap', icon: Map },
          { id: 'build' as ModuleId, label: 'Projects', icon: FolderGit2 },
          { id: 'mentor' as ModuleId, label: 'Mentor', icon: Bot },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center py-2 text-[11px] font-medium ${
                isActive ? 'text-[#4338CA]' : 'text-slate-500'
              }`}
            >
              <Icon className="h-4 w-4 mb-0.5" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open all modules"
          className="flex flex-col items-center justify-center py-2 text-[11px] font-medium text-slate-500"
        >
          <Menu className="h-4 w-4 mb-0.5" aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>

      {/* Workspace Command Search Modal */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search workspace"
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 no-print"
        >
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSearchOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
            <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
              <Search className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (searchResults.length === 0) return;
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActiveSearchIdx((idx) => (idx + 1) % searchResults.length);
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActiveSearchIdx((idx) =>
                      (idx - 1 + searchResults.length) % searchResults.length
                    );
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    const chosen = searchResults[activeSearchIdx] ?? searchResults[0];
                    if (chosen) navigateTo(chosen.module);
                  }
                }}
                placeholder="Search modules, roadmap tasks, skills, projects, or events..."
                aria-label="Search workspace items"
                className="w-full bg-transparent text-sm text-slate-900 focus:outline-none border-none p-0"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="rounded p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2 divide-y divide-slate-100">
              {searchResults.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No matching items found in your workspace.
                </div>
              ) : (
                searchResults.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.module)}
                    onMouseEnter={() => setActiveSearchIdx(idx)}
                    className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left ${
                      idx === activeSearchIdx ? 'bg-slate-100' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {item.subtitle}
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-[#4338CA] shrink-0">
                      Open
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Quick AI Career Mentor Drawer */}
      {mentorDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end no-print" role="dialog" aria-modal="true" aria-label="AI Career Mentor">
          <div
            className="fixed inset-0 bg-slate-900/25"
            onClick={() => setMentorDrawerOpen(false)}
          />
          <div className="relative z-10 h-full w-full max-w-lg border-l border-slate-200 bg-white shadow-xl">
            <AgentView
              workspace={workspace}
              messages={mentorMessages}
              activeModule={activeModule}
              geminiConfigured={geminiConfigured}
              onMessagesUpdate={setMentorMessages}
              onActionApplied={(ws, msgs, label) => {
                setWorkspace(ws);
                setMentorMessages(msgs);
                showToast(`Applied: ${label}`);
              }}
              compactDrawer
              onCloseDrawer={() => setMentorDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Action Feedback Toast */}
      {toastText && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 lg:bottom-5 right-5 z-50 rounded-lg bg-[#0F172A] px-4 py-2.5 text-xs font-medium text-white shadow-lg no-print"
        >
          {toastText}
        </div>
      )}
    </div>
  );
}
