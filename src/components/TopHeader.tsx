import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  Menu,
  MoreHorizontal,
  Pencil,
  Plus,
  Sparkles,
} from 'lucide-react';
import { figmaAssets } from '../assets/figma';
import type { CustomView, PageId, ViewMode } from '../types/crm';

interface TopHeaderProps {
  page: PageId;
  viewMode: ViewMode;
  savedViews?: CustomView[];
  activeCustomViewId?: string | null;
  editMode?: boolean;
  onChangeViewMode: (mode: ViewMode) => void;
  onApplyCustomView?: (view: CustomView) => void;
  onCreateClick: () => void;
  onCreateViewClick: () => void;
  onRefreshDashboard?: () => void;
  onEditLayoutClick?: () => void;
  onInstallInsightsClick?: () => void;
  onOpenDashboardSettings?: () => void;
  onOpenMobileMenu?: () => void;
}

const PAGE_LABELS: Record<PageId, string> = {
  home: 'Home',
  dashboard: 'Dashboard',
  leads: 'Leads',
  deals: 'Deals',
  contacts: 'Contacts',
  organizations: 'Organizations',
  notes: 'Notes',
  tasks: 'Tasks',
  'call-logs': 'Call Logs',
};

export function TopHeader({
  page,
  viewMode,
  savedViews = [],
  activeCustomViewId = null,
  editMode = false,
  onChangeViewMode,
  onApplyCustomView,
  onCreateClick,
  onCreateViewClick,
  onRefreshDashboard,
  onEditLayoutClick,
  onInstallInsightsClick,
  onOpenDashboardSettings,
  onOpenMobileMenu,
}: TopHeaderProps) {
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [homeMoreOpen, setHomeMoreOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setViewMenuOpen(false);
      }
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setHomeMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (page === 'home') {
    return (
      <header className="flex h-[42px] w-full shrink-0 items-center justify-between border-b border-[#ededed] px-3 md:px-[20px]">
        <div className="flex items-center gap-1.5">
          {onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              title="Open navigation"
              className="flex size-[28px] items-center justify-center rounded-[8px] text-[#525252] hover:bg-[#f3f3f3] md:hidden"
            >
              <Menu className="size-4" />
            </button>
          )}
          <span className="px-[2px] py-[4px] text-[16px] font-medium leading-[21.6px] tracking-[0.24px] text-[#383838]">
            Home
          </span>
        </div>
        <div className="relative flex items-center gap-[8px]" ref={moreRef}>
          <button
            type="button"
            onClick={onEditLayoutClick}
            className={`flex h-[28px] items-center gap-[8px] rounded-[8px] px-[8px] text-[14px] tracking-[0.28px] transition-colors ${
              editMode
                ? 'btn-accent text-white'
                : 'bg-[#f3f3f3] text-[#171717] hover:bg-[#e9e9e9]'
            }`}
          >
            <Pencil className="size-[14px]" strokeWidth={1.75} />
            <span>{editMode ? 'Done' : 'Edit'}</span>
          </button>
          <button
            type="button"
            onClick={() => setHomeMoreOpen((prev) => !prev)}
            title="More options"
            className="flex size-[28px] items-center justify-center rounded-[8px] bg-[#f3f3f3] text-[#171717] transition-colors hover:bg-[#e9e9e9]"
          >
            <MoreHorizontal className="size-[16px]" />
          </button>
          {homeMoreOpen && (
            <div className="shadow-menu-popover absolute right-0 top-[34px] z-30 w-[205px] rounded-[12px] bg-white p-[6px]">
              <button
                type="button"
                onClick={() => {
                  setHomeMoreOpen(false);
                  onEditLayoutClick?.();
                }}
                className="flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left text-[13px] text-[#383838] hover:bg-[#ededed]"
              >
                <Sparkles className="size-3.5 text-[#525252]" />
                <span>Edit agent default</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setHomeMoreOpen(false);
                  onEditLayoutClick?.();
                }}
                className="flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left text-[13px] text-[#383838] hover:bg-[#ededed]"
              >
                <Sparkles className="size-3.5 text-[#525252]" />
                <span>Edit manager default</span>
              </button>
              {onOpenDashboardSettings && (
                <button
                  type="button"
                  onClick={() => {
                    setHomeMoreOpen(false);
                    onOpenDashboardSettings();
                  }}
                  className="flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left text-[13px] text-[#383838] hover:bg-[#ededed]"
                >
                  <Pencil className="size-3.5 text-[#525252]" />
                  <span>Configure Home widgets</span>
                </button>
              )}
            </div>
          )}
        </div>
      </header>
    );
  }

  if (page === 'dashboard') {
    return (
      <header className="flex h-[42px] w-full shrink-0 items-center justify-between border-b border-[#ededed] px-3 md:px-[20px]">
        <div className="flex items-center gap-1.5">
          {onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              title="Open navigation"
              className="flex size-[28px] items-center justify-center rounded-[8px] text-[#525252] hover:bg-[#f3f3f3] md:hidden"
            >
              <Menu className="size-4" />
            </button>
          )}
          <span className="px-[2px] py-[4px] text-[16px] font-medium leading-[21.6px] tracking-[0.24px] text-[#383838]">
            Dashboard
          </span>
        </div>
        <div className="flex items-center gap-[6px] md:gap-[8px]">
          <button
            type="button"
            onClick={onInstallInsightsClick}
            className="flex h-[28px] items-center gap-[6px] rounded-[8px] bg-[#f3f3f3] px-[8px] text-[13px] tracking-[0.28px] text-[#171717] transition-colors hover:bg-[#e9e9e9] md:gap-[8px] md:text-[14px]"
          >
            <img alt="" src={figmaAssets.header.installInsights} className="size-[16px]" />
            <span className="hidden sm:inline">Install Insights</span>
          </button>
          <button
            type="button"
            onClick={onRefreshDashboard}
            className="flex h-[28px] items-center gap-[6px] rounded-[8px] bg-[#f3f3f3] px-[8px] text-[13px] tracking-[0.28px] text-[#171717] transition-colors hover:bg-[#e9e9e9] md:gap-[8px] md:text-[14px]"
          >
            <img alt="" src={figmaAssets.header.refresh} className="h-[16px] w-[20px] md:w-[24px]" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={onEditLayoutClick}
            className={`flex h-[28px] items-center gap-[6px] rounded-[8px] px-[8px] text-[13px] tracking-[0.28px] transition-colors md:gap-[8px] md:text-[14px] ${
              editMode
                ? 'btn-accent text-white'
                : 'bg-[#f3f3f3] text-[#171717] hover:bg-[#e9e9e9]'
            }`}
          >
            <img alt="" src={figmaAssets.header.edit} className="h-[16px] w-[20px] md:w-[24px]" />
            <span>{editMode ? 'Done' : 'Edit'}</span>
          </button>
        </div>
      </header>
    );
  }

  const activeCustomView = savedViews.find((v) => v.id === activeCustomViewId);
  const defaultViewLabel = page === 'notes' ? 'Notes View' : 'List';
  const currentViewLabel = activeCustomView
    ? activeCustomView.name
    : viewMode === 'kanban'
      ? 'Kanban'
      : viewMode === 'group-by'
        ? 'Group By'
        : defaultViewLabel;

  const currentViewIcon =
    viewMode === 'kanban'
      ? figmaAssets.toolbar.kanbanView
      : viewMode === 'group-by'
        ? figmaAssets.toolbar.groupByView
        : figmaAssets.toolbar.listView;

  return (
    <header className="flex h-[42px] w-full shrink-0 items-center justify-between border-b border-[#ededed] px-3 md:px-[20px]">
      <div className="relative flex min-w-0 items-center" ref={menuRef}>
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            title="Open navigation"
            className="mr-1.5 flex size-[28px] shrink-0 items-center justify-center rounded-[8px] text-[#525252] hover:bg-[#f3f3f3] md:hidden"
          >
            <Menu className="size-4" />
          </button>
        )}
        <span className="truncate px-[2px] py-[4px] text-[15px] font-medium leading-[21.6px] tracking-[0.24px] text-[#7c7c7c] md:text-[16px]">
          {PAGE_LABELS[page]}
        </span>
        <span className="px-[2px] text-[14px] leading-[18.9px] tracking-[0.28px] text-[#999999]">
          /
        </span>
        <button
          type="button"
          onClick={() => setViewMenuOpen((prev) => !prev)}
          className={`flex h-[28px] items-center gap-[8px] rounded-[8px] px-[8px] text-[14px] tracking-[0.28px] text-[#171717] transition-colors ${
            viewMenuOpen ? 'bg-[#e2e2e2]' : 'hover:bg-[#f3f3f3]'
          }`}
        >
          <img alt="" src={currentViewIcon} className="size-[16px]" />
          <span>{currentViewLabel}</span>
          <ChevronDown className="size-[14px] text-[#171717]" strokeWidth={1.75} />
        </button>

        {viewMenuOpen && (
          <div className="shadow-menu-popover absolute left-[62px] top-[34px] z-30 w-[210px] overflow-hidden rounded-[12px] bg-white">
            <div className="flex flex-col p-[6px]">
              <button
                type="button"
                onClick={() => {
                  onChangeViewMode('list');
                  setViewMenuOpen(false);
                }}
                className={`flex w-full items-center gap-[8px] rounded-[8px] px-[8px] py-[6px] text-left text-[14px] tracking-[0.28px] text-[#383838] ${
                  viewMode === 'list' && !activeCustomViewId ? 'bg-[#ededed]' : 'hover:bg-[#f5f5f5]'
                }`}
              >
                <img alt="" src={figmaAssets.toolbar.listView} className="size-[16px] shrink-0" />
                <span className="flex-1 truncate">{defaultViewLabel}</span>
                <span className="text-[12px] text-[#7c7c7c]">Default</span>
                {viewMode === 'list' && !activeCustomViewId && (
                  <Check className="size-[14px] text-[#383838]" />
                )}
              </button>

              {page !== 'notes' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeViewMode('kanban');
                      setViewMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-[8px] rounded-[8px] px-[8px] py-[6px] text-left text-[14px] tracking-[0.28px] text-[#383838] ${
                      viewMode === 'kanban' && !activeCustomViewId
                        ? 'bg-[#ededed]'
                        : 'hover:bg-[#f5f5f5]'
                    }`}
                  >
                    <img alt="" src={figmaAssets.toolbar.kanbanView} className="size-[16px] shrink-0" />
                    <span className="flex-1 truncate">Kanban</span>
                    {viewMode === 'kanban' && !activeCustomViewId && (
                      <Check className="size-[14px] text-[#383838]" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onChangeViewMode('group-by');
                      setViewMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-[8px] rounded-[8px] px-[8px] py-[6px] text-left text-[14px] tracking-[0.28px] text-[#383838] ${
                      viewMode === 'group-by' && !activeCustomViewId
                        ? 'bg-[#ededed]'
                        : 'hover:bg-[#f5f5f5]'
                    }`}
                  >
                    <img alt="" src={figmaAssets.toolbar.groupByView} className="size-[16px] shrink-0" />
                    <span className="flex-1 truncate">Group By</span>
                    {viewMode === 'group-by' && !activeCustomViewId && (
                      <Check className="size-[14px] text-[#383838]" />
                    )}
                  </button>
                </>
              )}

              {savedViews.length > 0 && onApplyCustomView && (
                <>
                  <div className="my-1 h-[1px] bg-[#ededed]" />
                  {savedViews.map((cv) => (
                    <button
                      key={cv.id}
                      type="button"
                      onClick={() => {
                        onApplyCustomView(cv);
                        setViewMenuOpen(false);
                      }}
                      className={`flex w-full items-center gap-[8px] rounded-[8px] px-[8px] py-[6px] text-left text-[13px] text-[#383838] ${
                        activeCustomViewId === cv.id ? 'bg-[#ededed]' : 'hover:bg-[#f5f5f5]'
                      }`}
                    >
                      <Bookmark className="size-[14px] shrink-0 text-[#525252]" />
                      <span className="flex-1 truncate">{cv.name}</span>
                      {activeCustomViewId === cv.id && (
                        <Check className="size-[14px] text-[#383838]" />
                      )}
                    </button>
                  ))}
                </>
              )}
            </div>
            <div className="border-t border-[#ededed] p-[6px]">
              <button
                type="button"
                onClick={() => {
                  setViewMenuOpen(false);
                  onCreateViewClick();
                }}
                className="flex w-full items-center gap-[8px] rounded-[8px] px-[8px] py-[6px] text-left text-[14px] tracking-[0.28px] text-[#383838] hover:bg-[#f5f5f5]"
              >
                <Plus className="size-[16px] text-[#525252]" strokeWidth={1.75} />
                <span>Create View</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onCreateClick}
        className="btn-accent flex h-[28px] items-center gap-[6px] rounded-[8px] px-[10px] text-[14px] tracking-[0.28px] text-white"
      >
        <Plus className="size-[15px] text-white" strokeWidth={2} />
        <span>Create</span>
      </button>
    </header>
  );
}
