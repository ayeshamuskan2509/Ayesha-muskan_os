import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Bot,
  CalendarDays,
  ClipboardCheck,
  Compass,
  FolderGit2,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Moon,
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
import type {
  AgentMessage,
  CareerOSWorkspace,
  ModuleId,
} from './types/career';
import {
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

interface NavItem {
  id: ModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'profile', label: 'My Career Profile', icon: UserCircle },
  { id: 'discover', label: 'Career Discovery', icon: Compass },
  { id: 'assessment', label: 'Skill Assessment', icon: ClipboardCheck },
  { id: 'roadmap', label: 'My Roadmap', icon: Map },
  { id: 'learn', label: 'Learning Hub', icon: BookOpen },
  { id: 'build', label: 'Project Lab', icon: FolderGit2 },
  { id: 'portfolio', label: 'My Portfolio', icon: UserCheck },
  { id: 'opportunities', label: 'Opportunities', icon: CalendarDays },
  { id: 'placement', label: 'Placement Preparation', icon: Award },
  { id: 'mentor', label: 'AI Career Mentor', icon: Bot },
  { id: 'analytics', label: 'Progress & Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [workspace, setWorkspace] = useState<CareerOSWorkspace | null>(null);
  const [mentorMessages, setMentorMessages] = useState<AgentMessage[]>([]);
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mentorDrawerOpen, setMentorDrawerOpen] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);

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
    setActiveModule('dashboard');
  };

  const handleSignOut = async () => {
    await apiLogout();
    setWorkspace(null);
    setMentorMessages([]);
    setMentorDrawerOpen(false);
    setMobileNavOpen(false);
  };

  const handleWorkspaceUpdate = (
    nextWorkspace: CareerOSWorkspace,
    toast?: string
  ) => {
    setWorkspace(nextWorkspace);
    if (toast) showToast(toast);
  };

  if (!workspace) {
    return (
      <AuthGate
        onAuthenticated={handleAuthenticated}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  const activeNav =
    NAV_ITEMS.find((item) => item.id === activeModule) ?? NAV_ITEMS[0];
  const completedTasks = workspace.roadmapTasks.filter((t) => t.completed).length;

  return (
    <div className="min-h-screen bg-[#F6F7FB] text-[#0F172A] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[260px] lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white no-print">
        <div className="flex h-16 items-center justify-between px-6 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActiveModule('dashboard')}
            className="font-display text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
          >
            CareerOS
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
                onClick={() => setActiveModule(item.id)}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors ${
                  isActive
                    ? 'bg-[#0F172A] text-white'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="text-xs font-medium truncate whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 px-4 py-3 space-y-2.5 text-xs text-slate-500">
          <button
            type="button"
            onClick={handleToggleTheme}
            className="w-full flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-indigo-600" />
              )}
              {theme === 'dark' ? 'Dark Theme' : 'Light Theme'}
            </span>
            <span className="text-[11px] text-slate-400">Switch</span>
          </button>
          <div className="flex items-center justify-between">
            <span className="truncate max-w-[140px]">
              {workspace.user.isDemo ? 'Demo Sandbox' : workspace.user.email}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-white border-r border-slate-200">
            <div className="flex h-16 items-center justify-between px-5 border-b border-slate-200">
              <span className="font-display text-lg font-bold text-slate-900">
                CareerOS
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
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
                    onClick={() => {
                      setActiveModule(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-left ${
                      isActive
                        ? 'bg-[#0F172A] text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="text-xs font-medium whitespace-nowrap">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-200 p-4 space-y-2.5 text-xs">
              <button
                type="button"
                onClick={handleToggleTheme}
                className="w-full flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <span className="inline-flex items-center gap-2">
                  {theme === 'dark' ? (
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                  ) : (
                    <Moon className="h-3.5 w-3.5 text-indigo-600" />
                  )}
                  {theme === 'dark' ? 'Dark Theme' : 'Light Theme'}
                </span>
                <span className="text-[11px] text-slate-400">Switch</span>
              </button>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 truncate">
                  {workspace.user.name}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-900"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col lg:pl-[260px] min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary action on right */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-8 border-b border-slate-200 bg-white/95 backdrop-blur-xs px-5 sm:px-8 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm truncate">
              <span className="font-medium text-slate-400 whitespace-nowrap shrink-0">
                CareerOS
              </span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate whitespace-nowrap">
                {activeNav.label}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMentorDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-medium text-white hover:bg-[#3730A3] transition-colors whitespace-nowrap shrink-0"
          >
            <Bot className="h-3.5 w-3.5" />
            Ask Career Mentor
          </button>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 px-5 py-8 sm:px-8 lg:px-10">
          <div className="mx-auto max-w-[1160px]">
            {activeModule === 'dashboard' && (
              <DashboardView
                workspace={workspace}
                onNavigate={setActiveModule}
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
                onNavigate={setActiveModule}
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
                onNavigate={setActiveModule}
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
          </div>
        </main>
      </div>

      {/* Slide-Over Quick AI Career Mentor Drawer */}
      {mentorDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end no-print">
          <div
            className="fixed inset-0 bg-slate-900/25"
            onClick={() => setMentorDrawerOpen(false)}
          />
          <div className="relative z-10 h-full w-full max-w-lg border-l border-slate-200 bg-white shadow-xl">
            <AgentView
              workspace={workspace}
              messages={mentorMessages}
              activeModule={activeModule}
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
        <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#0F172A] px-4 py-2.5 text-xs font-medium text-white shadow-lg no-print">
          {toastText}
        </div>
      )}
    </div>
  );
}
