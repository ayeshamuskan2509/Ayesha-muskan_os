import type { ModuleId } from '../types/career';

export const VALID_MODULES: ModuleId[] = [
  'dashboard',
  'profile',
  'discover',
  'assessment',
  'roadmap',
  'learn',
  'build',
  'portfolio',
  'opportunities',
  'placement',
  'mentor',
  'analytics',
  'settings',
];

export function moduleFromPathname(pathname: string): ModuleId {
  const cleaned = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!cleaned || cleaned === 'dashboard') return 'dashboard';
  if ((VALID_MODULES as string[]).includes(cleaned)) {
    return cleaned as ModuleId;
  }
  return 'dashboard';
}

export function pathnameForModule(module: ModuleId): string {
  return module === 'dashboard' ? '/dashboard' : `/${module}`;
}
