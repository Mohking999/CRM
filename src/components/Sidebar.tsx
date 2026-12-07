import { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Link2,
  LogOut,
  PanelLeft,
  PanelLeftOpen,
  Palette,
  Settings,
  User as UserIcon,
  X,
} from 'lucide-react';
import { figmaAssets } from '../assets/figma';
import type { UserProfile } from '../config/appConfig';
import type { AppMenuItem, PageId, SettingsTabId, ThemeMode, UserPresence } from '../types/crm';

interface SidebarProps {
  activePage: PageId;
  brandName: string;
  brandLogoDataUrl?: string;
  appMenu: AppMenuItem[];
  profile: UserProfile;
  theme: ThemeMode;
  presence: UserPresence;
  canResetWorkspace?: boolean;
  collapsed: boolean;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  unreadNotifications: number;
  isNotificationsOpen: boolean;
  isFlowOpen: boolean;
  onNavigate: (page: PageId) => void;
  onToggleCollapse: () => void;
  onOpenSearch: () => void;
  onToggleNotifications: () => void;
  onToggleFlow: () => void;
  onOpenSettings: (tab?: SettingsTabId) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onChangePresence: (presence: UserPresence) => void;
  onResetWorkspace: () => void;
  onSignOut?: () => void;
  onOpenDocumentation: () => void;
  onOpenAbout: () => void;
  onOpenCloud: () => void;
}

const NAV_ITEMS: { id: PageId; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: figmaAssets.nav.home },
  { id: 'dashboard', label: 'Dashboard', icon: figmaAssets.nav.dashboard },
  { id: 'leads', label: 'Leads', icon: figmaAssets.nav.leads },
  { id: 'deals', label: 'Deals', icon: figmaAssets.nav.deals },
  { id: 'contacts', label: 'Contacts', icon: figmaAssets.nav.contacts },
  { id: 'organizations', label: 'Organizations', icon: figmaAssets.nav.organizations },
  { id: 'notes', label: 'Notes', icon: figmaAssets.nav.notes },
  { id: 'tasks', label: 'Tasks', icon: figmaAssets.nav.tasks },
  { id: 'call-logs', label: 'Call Logs', icon: figmaAssets.nav.callLogs },
];

const VALID_PAGES = new Set<string>(NAV_ITEMS.map((i) => i.id));

const PRESENCE_DOT: Record<UserPresence, string> = {
  Active: 'bg-[#43ac79]',
  Away: 'bg-[#f59e0b]',
  Busy: 'bg-[#ef4444]',
};

function resolveMenuIcon(iconKey?: AppMenuItem['iconKey']) {
  if (iconKey === 'apps') return figmaAssets.settings.appMenu.apps;
  if (iconKey === 'settings') return figmaAssets.settings.appMenu.previewSettings;
  if (iconKey === 'cloud') return figmaAssets.settings.appMenu.cloud;
  if (iconKey === 'help') return figmaAssets.settings.appMenu.previewHelp;
  if (iconKey === 'docs') return figmaAssets.settings.appMenu.docs;
  if (iconKey === 'about') return figmaAssets.settings.appMenu.about;
  return null;
}

export function Sidebar({
  activePage,
  brandName,
  brandLogoDataUrl,
  appMenu,
  profile,
  theme,
  presence,
  canResetWorkspace = true,
  collapsed,
  mobileOpen = false,
  onCloseMobile,
  unreadNotifications,
  isNotificationsOpen,
  isFlowOpen,
  onNavigate,
  onToggleCollapse,
  onOpenSearch,
  onToggleNotifications,
  onToggleFlow,
  onOpenSettings,
  onChangeTheme,
  onChangePresence,
  onResetWorkspace,
  onSignOut,
  onOpenDocumentation,
  onOpenAbout,
  onOpenCloud,
}: SidebarProps) {
  const [appMenuOpen, setAppMenuOpen] = useState(false);
  const [expandedSubmenuId, setExpandedSubmenuId] = useState<string | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [userSubmenu, setUserSubmenu] = useState<null | 'theme' | 'presence'>(null);
  const appMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (appMenuRef.current && !appMenuRef.current.contains(e.target as Node)) {
        setAppMenuOpen(false);
        setExpandedSubmenuId(null);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
        setUserSubmenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleMenuItemClick = (item: AppMenuItem) => {
    if (item.kind === 'submenu' || (item.children && item.children.length > 0)) {
      setExpandedSubmenuId((prev) => (prev === item.id ? null : item.id));
      return;
    }
    setAppMenuOpen(false);
    setExpandedSubmenuId(null);

    if (item.id === 'menu-settings') {
      onOpenSettings('preferences');
    } else if (item.id === 'menu-cloud') {
      onOpenCloud();
    } else if (item.id === 'menu-help' || item.id === 'menu-docs') {
      onOpenDocumentation();
    } else if (item.id === 'menu-about') {
      onOpenAbout();
    } else if (item.id === 'menu-apps') {
      onNavigate('home');
    } else if (item.url) {
      const cleaned = item.url.replace(/^#\/?/, '').trim();
      if (VALID_PAGES.has(cleaned)) {
        onNavigate(cleaned as PageId);
      } else if (/^https?:\/\//i.test(item.url)) {
        window.open(item.url, '_blank', 'noopener,noreferrer');
      }
    }
  };

  if (collapsed && !mobileOpen) {
    return (
      <aside className="hidden h-full w-[56px] shrink-0 flex-col items-center justify-between border-r border-[#ededed] bg-[#f8f8f8] py-2 select-none md:flex">
        <div className="flex w-full flex-col items-center gap-1 px-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Expand sidebar"
            className="flex h-[36px] w-full items-center justify-center rounded-[8px] text-[#7c7c7c] transition-colors hover:bg-[#efefef] hover:text-[#171717]"
          >
            <PanelLeftOpen className="size-4" />
          </button>

          <div className="my-1 flex w-full flex-col gap-1 border-b border-[#ededed] pb-2">
            <button
              type="button"
              onClick={onOpenSearch}
              title="Search (Ctrl + K)"
              className="flex h-[28px] w-full items-center justify-center rounded-[8px] hover:bg-[#efefef]"
            >
              <img alt="Search" src={figmaAssets.nav.search} className="size-4" />
            </button>
            <button
              type="button"
              onClick={onToggleNotifications}
              title="Notifications"
              className={`relative flex h-[28px] w-full items-center justify-center rounded-[8px] transition-colors ${
                isNotificationsOpen ? 'bg-white shadow-nav-active' : 'hover:bg-[#efefef]'
              }`}
            >
              <img alt="Notifications" src={figmaAssets.nav.notifications} className="size-4" />
              {unreadNotifications > 0 && (
                <span className="absolute right-2 top-1.5 size-1.5 rounded-full bg-[#171717]" />
              )}
            </button>
            <button
              type="button"
              onClick={onToggleFlow}
              title="AI Assistant (Ctrl + I)"
              className={`flex h-[28px] w-full items-center justify-center rounded-[8px] transition-colors ${
                isFlowOpen ? 'bg-white shadow-nav-active' : 'hover:bg-[#efefef]'
              }`}
            >
              <img alt="AI Assistant" src={figmaAssets.nav.flow} className="size-4" />
            </button>
          </div>

          <nav className="flex w-full flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  title={item.label}
                  className={`flex h-[28px] w-full items-center justify-center rounded-[8px] transition-colors ${
                    active ? 'bg-white shadow-nav-active' : 'hover:bg-[#efefef]'
                  }`}
                >
                  <img alt={item.label} src={item.icon} className="size-4" />
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => onOpenSettings('profile')}
          title={`${profile.name} — Settings`}
          className="relative flex size-9 items-center justify-center rounded-[8px] hover:bg-[#efefef]"
        >
          <span className="flex size-6 items-center justify-center rounded-full bg-[#f3f3f3] text-[14px] font-medium uppercase text-[#7c7c7c]">
            {profile.initial}
          </span>
          <span
            className={`absolute bottom-1.5 right-1.5 size-2 rounded-full ring-2 ring-white ${PRESENCE_DOT[presence]}`}
          />
        </button>
      </aside>
    );
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 md:hidden"
          onClick={onCloseMobile}
        />
      )}
      <aside
        className={`${
          mobileOpen ? 'fixed inset-y-0 left-0 z-50 flex w-[260px]' : 'hidden'
        } h-full shrink-0 flex-col border-r border-[#ededed] bg-[#f8f8f8] p-[8px] select-none md:static md:flex md:w-[240px]`}
      >
      {/* Brand header + App Menu */}
      <div
        ref={appMenuRef}
        className="relative flex h-[36px] w-full shrink-0 items-center justify-between rounded-[8px] px-[4px]"
      >
        <button
          type="button"
          onClick={() => setAppMenuOpen((prev) => !prev)}
          className="flex items-center gap-[8px] rounded-[6px] px-1 py-1 text-left transition-colors hover:bg-[#efefef] focus:outline-none"
        >
          {brandLogoDataUrl ? (
            <img
              alt={brandName}
              src={brandLogoDataUrl}
              className="size-[24px] shrink-0 rounded-[8px] object-cover"
            />
          ) : (
            <div className="relative size-[24px] shrink-0 overflow-hidden rounded-[8px]">
              <img alt="" src={figmaAssets.logoBg} className="absolute inset-0 size-full" />
            </div>
          )}
          <span className="text-[14px] font-medium leading-[14px] tracking-[0.21px] text-[#0f0f0f]">
            {brandName}
          </span>
        </button>
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Collapse sidebar"
          className="hidden size-[24px] items-center justify-center rounded-[6px] text-[#7c7c7c] transition-colors hover:bg-[#efefef] hover:text-[#171717] md:flex"
        >
          <PanelLeft className="size-4" strokeWidth={1.75} />
        </button>
        {mobileOpen && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            title="Close navigation"
            className="flex size-[26px] items-center justify-center rounded-[6px] text-[#7c7c7c] transition-colors hover:bg-[#efefef] hover:text-[#171717] md:hidden"
          >
            <X className="size-4" strokeWidth={1.75} />
          </button>
        )}

        {appMenuOpen && (
          <div className="shadow-menu-popover absolute left-[4px] top-[40px] z-40 w-[224px] rounded-[12px] bg-white p-[6px]">
            {appMenu
              .filter((m) => !m.hidden)
              .map((item) => {
                if (item.kind === 'divider') {
                  return <div key={item.id} className="my-1 h-[1px] bg-[#ededed]" />;
                }
                const icon = resolveMenuIcon(item.iconKey);
                const isSubOpen = expandedSubmenuId === item.id;
                const hasSub = item.kind === 'submenu' || (item.children && item.children.length > 0);
                return (
                  <div key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleMenuItemClick(item)}
                      className="flex w-full items-center justify-between rounded-[8px] px-2 py-1.5 text-left text-[13px] text-[#171717] hover:bg-[#f3f3f3]"
                    >
                      <span className="flex items-center gap-2">
                        {icon ? (
                          <img alt="" src={icon} className="size-[14px]" />
                        ) : (
                          <Link2 className="size-[14px] text-[#525252]" />
                        )}
                        <span>{item.label}</span>
                      </span>
                      {(item.iconKey === 'apps' || hasSub) && (
                        <ChevronRight
                          className={`size-3.5 text-[#7c7c7c] transition-transform ${
                            isSubOpen ? 'rotate-90' : ''
                          }`}
                        />
                      )}
                    </button>
                    {isSubOpen && item.children && (
                      <div className="ml-4 mt-0.5 flex flex-col gap-0.5 border-l border-[#ededed] pl-2">
                        {item.children
                          .filter((c) => !c.hidden)
                          .map((child) => {
                            const cIcon = resolveMenuIcon(child.iconKey);
                            return (
                              <button
                                key={child.id}
                                type="button"
                                onClick={() => handleMenuItemClick(child)}
                                className="flex w-full items-center gap-2 rounded-[6px] px-2 py-1 text-left text-[12px] text-[#383838] hover:bg-[#f3f3f3]"
                              >
                                {cIcon ? (
                                  <img alt="" src={cIcon} className="size-[13px]" />
                                ) : (
                                  <Link2 className="size-[13px] text-[#525252]" />
                                )}
                                <span>{child.label}</span>
                              </button>
                            );
                          })}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* Scrollable nav area */}
      <div className="mt-[8px] flex min-h-0 flex-1 flex-col gap-[4px] overflow-y-auto">
        <div className="flex flex-col gap-[4px] pb-[12px]">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex h-[28px] w-full items-center rounded-[8px] pl-[8px] pr-[4px] text-left transition-colors hover:bg-[#efefef]"
          >
            <img alt="" src={figmaAssets.nav.search} className="size-[16px] shrink-0" />
            <span className="ml-[8px] flex-1 truncate text-[13px] leading-[14.95px] tracking-[0.26px] text-[#525252]">
              Search
            </span>
            <span className="inline-flex h-[22px] items-center gap-[2px] rounded-[4px] bg-[#f3f3f3] px-[6px] text-[11px] uppercase tracking-[0.26px] text-[#7c7c7c]">
              <span>Ctrl</span>
              <span className="font-mono text-[10px] opacity-60">+</span>
              <span>K</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleNotifications}
            className={`flex h-[28px] w-full items-center rounded-[8px] pl-[8px] pr-[8px] text-left transition-colors ${
              isNotificationsOpen
                ? 'bg-white text-[#171717] shadow-nav-active'
                : 'text-[#525252] hover:bg-[#efefef]'
            }`}
          >
            <img alt="" src={figmaAssets.nav.notifications} className="size-[16px] shrink-0" />
            <span className="ml-[8px] flex-1 truncate text-[13px] leading-[14.95px] tracking-[0.26px]">
              Notifications
            </span>
            {unreadNotifications > 0 && (
              <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#171717] px-1 text-[11px] font-medium text-white">
                {unreadNotifications}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleFlow}
            className={`flex h-[28px] w-full items-center rounded-[8px] pl-[8px] pr-[4px] text-left transition-colors ${
              isFlowOpen
                ? 'bg-white text-[#171717] shadow-nav-active'
                : 'text-[#525252] hover:bg-[#efefef]'
            }`}
          >
            <img alt="" src={figmaAssets.nav.flow} className="size-[16px] shrink-0" />
            <span className="ml-[8px] flex-1 truncate text-[13px] leading-[14.95px] tracking-[0.26px]">
              AI Assistant
            </span>
            <span className="inline-flex h-[22px] items-center gap-[2px] rounded-[4px] bg-[#f3f3f3] px-[6px] text-[11px] uppercase tracking-[0.26px] text-[#7c7c7c]">
              <span>Ctrl</span>
              <span className="font-mono text-[10px] opacity-60">+</span>
              <span>I</span>
            </span>
          </button>
        </div>

        {/* Main CRM entity links */}
        <nav className="flex flex-col gap-[4px]">
          {NAV_ITEMS.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex h-[28px] w-full items-center rounded-[8px] pl-[8px] pr-[8px] text-left transition-colors ${
                  active
                    ? 'bg-white text-[#171717] shadow-nav-active'
                    : 'text-[#525252] hover:bg-[#efefef]'
                }`}
              >
                <img alt="" src={item.icon} className="size-[16px] shrink-0" />
                <span className="ml-[8px] truncate text-[13px] leading-[17.55px] tracking-[0.26px]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Menu matching Frappe live footer popover */}
      <div
        ref={userMenuRef}
        className="relative flex shrink-0 flex-col gap-[4px] border-t border-[#ededed] pt-[8px]"
      >
        <button
          type="button"
          onClick={() => {
            setUserMenuOpen((prev) => !prev);
            setUserSubmenu(null);
          }}
          className="group flex h-[36px] w-full items-center justify-between rounded-[8px] px-[6px] text-left transition-colors hover:bg-[#efefef]"
        >
          <div className="flex min-w-0 items-center">
            <div className="relative flex size-[24px] shrink-0 items-center justify-center rounded-full bg-[#f3f3f3]">
              <span className="text-[14px] font-medium uppercase leading-[18.9px] tracking-[0.28px] text-[#7c7c7c]">
                {profile.initial}
              </span>
              <span
                className={`absolute left-[16px] top-[16px] size-[8px] rounded-full shadow-[0px_0px_0px_2px_white] ${PRESENCE_DOT[presence]}`}
              />
            </div>
            <span className="ml-[8px] truncate text-[13px] leading-[17.55px] tracking-[0.26px] text-[#171717]">
              {profile.name}
            </span>
          </div>
          <Settings className="size-[14px] shrink-0 text-[#7c7c7c] opacity-0 transition-opacity group-hover:opacity-100" />
        </button>

        {userMenuOpen && (
          <div className="shadow-menu-popover absolute bottom-[46px] left-[4px] z-40 w-[224px] rounded-[12px] bg-white p-[6px]">
            <div className="mb-1 border-b border-[#ededed] px-2 pb-2 pt-1">
              <p className="truncate text-[13px] font-medium text-[#171717]">{profile.name}</p>
              <p className="truncate text-[11px] text-[#7c7c7c]">
                {profile.email || 'Workspace Administrator'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setUserMenuOpen(false);
                onOpenSettings('profile');
              }}
              className="flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left text-[13px] text-[#171717] hover:bg-[#f3f3f3]"
            >
              <UserIcon className="size-3.5 text-[#525252]" />
              <span>My settings</span>
            </button>

            <div>
              <button
                type="button"
                onClick={() => setUserSubmenu((s) => (s === 'theme' ? null : 'theme'))}
                className="flex w-full items-center justify-between rounded-[8px] px-2 py-1.5 text-left text-[13px] text-[#171717] hover:bg-[#f3f3f3]"
              >
                <span className="flex items-center gap-2">
                  <Palette className="size-3.5 text-[#525252]" />
                  <span>Theme ({theme})</span>
                </span>
                <ChevronRight
                  className={`size-3.5 text-[#7c7c7c] transition-transform ${
                    userSubmenu === 'theme' ? 'rotate-90' : ''
                  }`}
                />
              </button>
              {userSubmenu === 'theme' && (
                <div className="ml-4 mt-0.5 flex flex-col gap-0.5 border-l border-[#ededed] pl-2">
                  {(['light', 'dark', 'system'] as ThemeMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        onChangeTheme(m);
                        setUserMenuOpen(false);
                      }}
                      className={`rounded-[6px] px-2 py-1 text-left text-[12px] capitalize ${
                        theme === m ? 'bg-[#ededed] font-medium text-[#171717]' : 'text-[#525252] hover:bg-[#f3f3f3]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={() => setUserSubmenu((s) => (s === 'presence' ? null : 'presence'))}
                className="flex w-full items-center justify-between rounded-[8px] px-2 py-1.5 text-left text-[13px] text-[#171717] hover:bg-[#f3f3f3]"
              >
                <span className="flex items-center gap-2">
                  <span className={`size-2.5 rounded-full ${PRESENCE_DOT[presence]}`} />
                  <span>{presence}</span>
                </span>
                <ChevronRight
                  className={`size-3.5 text-[#7c7c7c] transition-transform ${
                    userSubmenu === 'presence' ? 'rotate-90' : ''
                  }`}
                />
              </button>
              {userSubmenu === 'presence' && (
                <div className="ml-4 mt-0.5 flex flex-col gap-0.5 border-l border-[#ededed] pl-2">
                  {(['Active', 'Away', 'Busy'] as UserPresence[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        onChangePresence(p);
                        setUserMenuOpen(false);
                      }}
                      className={`flex items-center gap-2 rounded-[6px] px-2 py-1 text-left text-[12px] ${
                        presence === p
                          ? 'bg-[#ededed] font-medium text-[#171717]'
                          : 'text-[#525252] hover:bg-[#f3f3f3]'
                      }`}
                    >
                      <span className={`size-2 rounded-full ${PRESENCE_DOT[p]}`} />
                      <span>{p}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="my-1 h-[1px] bg-[#ededed]" />

            {canResetWorkspace && (
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(false);
                  onResetWorkspace();
                }}
                className="flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left text-[13px] text-[#525252] hover:bg-[#f3f3f3] hover:text-[#171717]"
              >
                <LogOut className="size-3.5" />
                <span>Reset workspace</span>
              </button>
            )}

            {onSignOut && (
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(false);
                  onSignOut();
                }}
                className="flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left text-[13px] text-[#525252] hover:bg-[#f3f3f3] hover:text-[#171717]"
              >
                <LogOut className="size-3.5" />
                <span>Sign out</span>
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
    </>
  );
}
