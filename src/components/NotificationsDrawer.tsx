import { useState } from 'react';
import { CheckCheck, ChevronDown, Tag, X } from 'lucide-react';
import { figmaAssets } from '../assets/figma';
import type { NotificationItem } from '../types/crm';

interface NotificationsDrawerProps {
  open: boolean;
  sidebarCollapsed: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onMarkRead: (id: string) => void;
}

const CATEGORIES: Array<'All categories' | NotificationItem['category']> = [
  'All categories',
  'Leads',
  'Deals',
  'Tasks',
  'Calls',
  'System',
];

export function NotificationsDrawer({
  open,
  sidebarCollapsed,
  notifications,
  onClose,
  onMarkAllRead,
  onMarkRead,
}: NotificationsDrawerProps) {
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All categories');
  const [catMenuOpen, setCatMenuOpen] = useState(false);

  if (!open) return null;

  const filtered = notifications.filter((n) => {
    if (tab === 'unread' && n.read) return false;
    if (category !== 'All categories' && n.category !== category) return false;
    return true;
  });

  return (
    <div
      className={`shadow-notifications-drawer fixed bottom-0 left-0 top-0 z-40 flex w-full flex-col border-r border-[#ededed] bg-white sm:w-[350px] ${
        sidebarCollapsed ? 'md:left-[56px]' : 'md:left-[240px]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#ededed] px-[16px] py-[10px]">
        <span className="text-[16px] font-medium leading-[21.6px] tracking-[0.24px] text-[#171717]">
          Notifications
        </span>
        <div className="flex items-center gap-1">
          {notifications.some((n) => !n.read) && (
            <button
              type="button"
              onClick={onMarkAllRead}
              title="Mark all as read"
              className="flex size-[28px] items-center justify-center rounded-[8px] text-[#525252] transition-colors hover:bg-[#f3f3f3] hover:text-[#171717]"
            >
              <CheckCheck className="size-[15px]" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            title="Close notifications"
            className="flex size-[28px] items-center justify-center rounded-[8px] text-[#171717] transition-colors hover:bg-[#f3f3f3]"
          >
            <X className="size-[16px]" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="flex items-center justify-between px-[16px] pb-[8px] pt-[12px]">
        <div className="relative flex h-[28px] items-center rounded-[8px] bg-[#f3f3f3] p-[1px]">
          <button
            type="button"
            onClick={() => setTab('all')}
            className={`h-[26px] rounded-[7px] px-[8px] text-[13px] tracking-[0.26px] transition-all ${
              tab === 'all'
                ? 'bg-white text-[#171717] shadow-segmented-thumb'
                : 'text-[#7c7c7c] hover:text-[#171717]'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setTab('unread')}
            className={`h-[26px] rounded-[7px] px-[8px] text-[13px] tracking-[0.26px] transition-all ${
              tab === 'unread'
                ? 'bg-white text-[#171717] shadow-segmented-thumb'
                : 'text-[#7c7c7c] hover:text-[#171717]'
            }`}
          >
            Unread
          </button>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setCatMenuOpen((prev) => !prev)}
            className="flex h-[28px] items-center gap-[6px] rounded-[8px] bg-[#f3f3f3] px-[8px] text-[14px] tracking-[0.28px] text-[#171717] hover:bg-[#eaeaea]"
          >
            <Tag className="size-[14px] text-[#171717]" strokeWidth={1.75} />
            <span className="max-w-[105px] truncate text-[13px]">{category}</span>
            <ChevronDown className="size-[14px] text-[#171717]" strokeWidth={1.75} />
          </button>
          {catMenuOpen && (
            <div className="shadow-menu-popover absolute right-0 top-[34px] z-20 w-[160px] rounded-[12px] bg-white p-[6px]">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    setCatMenuOpen(false);
                  }}
                  className={`flex w-full items-center rounded-[8px] px-2 py-1.5 text-left text-[13px] ${
                    category === cat
                      ? 'bg-[#ededed] text-[#171717]'
                      : 'text-[#525252] hover:bg-[#f5f5f5]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Notifications Body */}
      <div className="flex-1 overflow-y-auto px-[16px] py-[8px]">
        {filtered.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center pb-12 text-center">
            <img
              alt=""
              src={figmaAssets.empty.notifications}
              className="mb-[12px] size-[30px]"
            />
            <p className="text-[16px] font-medium leading-[21.6px] tracking-[0.24px] text-[#171717]">
              No New Notifications
            </p>
            <p className="mt-[4px] text-[14px] leading-[21px] tracking-[0.28px] text-[#525252]">
              You have no new notifications
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onMarkRead(item.id)}
                className={`flex flex-col gap-1 rounded-[8px] border p-3 text-left transition-colors ${
                  item.read
                    ? 'border-[#ededed] bg-white'
                    : 'border-[#e2e2e2] bg-[#fafafa] hover:bg-[#f5f5f5]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-[#171717]">
                    {item.title}
                  </span>
                  {!item.read && (
                    <span className="size-2 shrink-0 rounded-full bg-[#171717]" />
                  )}
                </div>
                <p className="text-[12px] leading-[17px] text-[#525252]">
                  {item.description}
                </p>
                <div className="mt-1 flex items-center justify-between text-[11px] text-[#999999]">
                  <span>{item.category}</span>
                  <span>{item.timestamp}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
