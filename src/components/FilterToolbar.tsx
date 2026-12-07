import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  Layers,
  MoreHorizontal,
  RotateCw,
  X,
} from 'lucide-react';
import { figmaAssets } from '../assets/figma';
import type { EntityPageId } from '../types/crm';

export interface FilterFieldConfig {
  key: string;
  label: string;
  kind: 'text' | 'select' | 'date';
  options?: string[];
  widthClass?: string;
}

export interface SortConfig {
  field: string;
  direction: 'asc' | 'desc';
}

interface FilterToolbarProps {
  entity: EntityPageId;
  fields: FilterFieldConfig[];
  values: Record<string, string>;
  onChangeValue: (key: string, val: string) => void;
  onClearAll: () => void;
  showGroupButton?: boolean;
  groupField?: string;
  groupOptions?: { key: string; label: string }[];
  onChangeGroupField?: (key: string) => void;
  showColumnsButton?: boolean;
  columns?: { key: string; label: string; visible: boolean }[];
  onToggleColumn?: (key: string) => void;
  sortConfig: SortConfig;
  sortOptions: { key: string; label: string }[];
  onChangeSort: (cfg: SortConfig) => void;
  isRefreshing?: boolean;
  onRefresh: () => void;
  onImportClick?: () => void;
  onExportCsv?: () => void;
}

export function FilterToolbar({
  fields,
  values,
  onChangeValue,
  onClearAll,
  showGroupButton = false,
  groupField,
  groupOptions = [],
  onChangeGroupField,
  showColumnsButton = true,
  columns = [],
  onToggleColumn,
  sortConfig,
  sortOptions,
  onChangeSort,
  isRefreshing = false,
  onRefresh,
  onImportClick,
  onExportCsv,
}: FilterToolbarProps) {
  const [openMenu, setOpenMenu] = useState<
    null | 'group' | 'filter' | 'sort' | 'columns' | 'more' | string
  >(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const activeFilterCount = Object.values(values).filter((v) => v.trim() !== '').length;

  return (
    <div
      ref={containerRef}
      className="flex min-h-[60px] w-full shrink-0 flex-wrap items-center justify-between gap-[8px] px-3 py-3 sm:min-h-[68px] sm:px-[20px] sm:py-[16px]"
    >
      {/* Left: inline filter inputs & selects */}
      <div className="flex flex-wrap items-center gap-[8px]">
        {fields.map((field) => {
          const val = values[field.key] ?? '';
          if (field.kind === 'select') {
            const isOpen = openMenu === `select:${field.key}`;
            return (
              <div key={field.key} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu(isOpen ? null : `select:${field.key}`)}
                  className={`flex h-[28px] min-w-[144px] items-center justify-between gap-[8px] rounded-[8px] border px-[8px] text-[14px] tracking-[0.28px] transition-colors ${
                    val
                      ? 'border-[#d4d4d4] bg-[#ededed] text-[#171717]'
                      : 'border-[#f3f3f3] bg-[#f3f3f3] text-[#999999] hover:border-[#e2e2e2]'
                  }`}
                >
                  <span className="truncate">{val || field.label}</span>
                  <ChevronDown className="size-[14px] shrink-0 text-[#7c7c7c]" />
                </button>
                {isOpen && (
                  <div className="shadow-menu-popover absolute left-0 top-[34px] z-30 min-w-[168px] rounded-[12px] bg-white p-[6px]">
                    <button
                      type="button"
                      onClick={() => {
                        onChangeValue(field.key, '');
                        setOpenMenu(null);
                      }}
                      className="flex w-full items-center justify-between rounded-[8px] px-[8px] py-[6px] text-left text-[13px] text-[#7c7c7c] hover:bg-[#f5f5f5]"
                    >
                      <span>All {field.label}</span>
                      {!val && <Check className="size-3.5 text-[#171717]" />}
                    </button>
                    {field.options?.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          onChangeValue(field.key, opt);
                          setOpenMenu(null);
                        }}
                        className={`flex w-full items-center justify-between rounded-[8px] px-[8px] py-[6px] text-left text-[13px] ${
                          val === opt
                            ? 'bg-[#ededed] text-[#171717]'
                            : 'text-[#383838] hover:bg-[#f5f5f5]'
                        }`}
                      >
                        <span>{opt}</span>
                        {val === opt && <Check className="size-3.5 text-[#171717]" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          if (field.kind === 'date') {
            return (
              <div
                key={field.key}
                className="relative flex h-[28px] w-[228px] items-center rounded-[8px] border border-[#f3f3f3] bg-[#f3f3f3] pl-[8px] pr-[28px] focus-within:border-[#d4d4d4] focus-within:bg-white"
              >
                <input
                  type={val ? 'date' : 'text'}
                  value={val}
                  onFocus={(e) => {
                    e.currentTarget.type = 'date';
                  }}
                  onBlur={(e) => {
                    if (!e.currentTarget.value) e.currentTarget.type = 'text';
                  }}
                  onChange={(e) => onChangeValue(field.key, e.target.value)}
                  placeholder={field.label}
                  className="w-full bg-transparent text-[14px] tracking-[0.28px] text-[#171717] placeholder:text-[#999999] focus:outline-none"
                />
                <Calendar className="pointer-events-none absolute right-[8px] size-[14px] text-[#171717]" />
              </div>
            );
          }

          return (
            <input
              key={field.key}
              data-crm-filter-input="true"
              type="text"
              value={val}
              onChange={(e) => onChangeValue(field.key, e.target.value)}
              placeholder={field.label}
              className={`h-[28px] ${
                field.widthClass ?? 'w-[180px]'
              } min-w-[144px] rounded-[8px] border border-[#f3f3f3] bg-[#f3f3f3] px-[8px] text-[14px] tracking-[0.28px] text-[#171717] placeholder:text-[#999999] transition-colors focus:border-[#d4d4d4] focus:bg-white focus:outline-none`}
            />
          );
        })}

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="flex h-[28px] items-center gap-1 rounded-[8px] px-2 text-[12px] text-[#7c7c7c] hover:bg-[#f3f3f3] hover:text-[#171717]"
          >
            <X className="size-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Right: divider + Refresh, Group, Filter, Sort, Columns, More */}
      <div className="flex flex-wrap items-center gap-[8px]">
        <div className="mr-[2px] hidden h-[25px] w-[1px] bg-[#ededed] lg:block" />

        <button
          type="button"
          onClick={onRefresh}
          title="Refresh list"
          className="flex size-[28px] items-center justify-center rounded-[8px] bg-[#f3f3f3] text-[#171717] transition-colors hover:bg-[#e8e8e8]"
        >
          <RotateCw
            className={`size-[14px] ${isRefreshing ? 'animate-spin' : ''}`}
            strokeWidth={1.75}
          />
        </button>

        {showGroupButton && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'group' ? null : 'group')}
              className={`flex h-[28px] items-center gap-[8px] rounded-[8px] px-[8px] text-[14px] tracking-[0.28px] text-[#171717] transition-colors ${
                groupField ? 'bg-[#e2e2e2]' : 'bg-[#f3f3f3] hover:bg-[#e8e8e8]'
              }`}
            >
              <Layers className="size-[15px]" strokeWidth={1.75} />
              <span>Group</span>
            </button>
            {openMenu === 'group' && (
              <div className="shadow-menu-popover absolute right-0 top-[34px] z-30 w-[180px] rounded-[12px] bg-white p-[6px]">
                <button
                  type="button"
                  onClick={() => {
                    onChangeGroupField?.('');
                    setOpenMenu(null);
                  }}
                  className="flex w-full items-center justify-between rounded-[8px] px-2 py-1.5 text-left text-[13px] text-[#7c7c7c] hover:bg-[#f5f5f5]"
                >
                  <span>None</span>
                  {!groupField && <Check className="size-3.5 text-[#171717]" />}
                </button>
                {groupOptions.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      onChangeGroupField?.(opt.key);
                      setOpenMenu(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-[8px] px-2 py-1.5 text-left text-[13px] ${
                      groupField === opt.key
                        ? 'bg-[#ededed] text-[#171717]'
                        : 'text-[#383838] hover:bg-[#f5f5f5]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {groupField === opt.key && <Check className="size-3.5 text-[#171717]" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Filter popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'filter' ? null : 'filter')}
            className={`flex h-[28px] items-center gap-[8px] rounded-[8px] px-[8px] text-[14px] tracking-[0.28px] text-[#171717] transition-colors ${
              activeFilterCount > 0 ? 'bg-[#e2e2e2]' : 'bg-[#f3f3f3] hover:bg-[#e8e8e8]'
            }`}
          >
            <img alt="" src={figmaAssets.toolbar.filter} className="size-[16px]" />
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-[#171717] px-1.5 text-[11px] text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
          {openMenu === 'filter' && (
            <div className="shadow-menu-popover absolute right-0 top-[34px] z-30 w-[260px] rounded-[12px] bg-white p-[10px]">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[12px] font-medium text-[#7c7c7c]">Quick Filters</span>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={onClearAll}
                    className="text-[12px] text-[#171717] underline"
                  >
                    Reset
                  </button>
                )}
              </div>
              <div className="flex flex-col gap-2">
                {fields.map((f) => (
                  <label key={f.key} className="flex flex-col gap-1 text-[12px] text-[#525252]">
                    {f.label}
                    {f.kind === 'select' ? (
                      <select
                        value={values[f.key] ?? ''}
                        onChange={(e) => onChangeValue(f.key, e.target.value)}
                        className="h-[28px] rounded-[6px] border border-[#e2e2e2] bg-white px-2 text-[13px] text-[#171717]"
                      >
                        <option value="">All</option>
                        {f.options?.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={f.kind === 'date' ? 'date' : 'text'}
                        value={values[f.key] ?? ''}
                        onChange={(e) => onChangeValue(f.key, e.target.value)}
                        placeholder={`Filter by ${f.label.toLowerCase()}...`}
                        className="h-[28px] rounded-[6px] border border-[#e2e2e2] bg-white px-2 text-[13px] text-[#171717]"
                      />
                    )}
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sort popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'sort' ? null : 'sort')}
            className="flex h-[28px] items-center gap-[8px] rounded-[8px] bg-[#f3f3f3] px-[8px] text-[14px] tracking-[0.28px] text-[#171717] transition-colors hover:bg-[#e8e8e8]"
          >
            <img alt="" src={figmaAssets.toolbar.sort} className="size-[16px]" />
            <span>Sort</span>
          </button>
          {openMenu === 'sort' && (
            <div className="shadow-menu-popover absolute right-0 top-[34px] z-30 w-[210px] rounded-[12px] bg-white p-[6px]">
              <div className="px-2 py-1 text-[11px] font-medium text-[#999999]">Sort by</div>
              {sortOptions.map((opt) => {
                const active = sortConfig.field === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      onChangeSort({
                        field: opt.key,
                        direction:
                          active && sortConfig.direction === 'asc' ? 'desc' : 'asc',
                      });
                      setOpenMenu(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-[8px] px-2 py-1.5 text-left text-[13px] ${
                      active ? 'bg-[#ededed] text-[#171717]' : 'text-[#383838] hover:bg-[#f5f5f5]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {active && (
                      <span className="text-[11px] uppercase text-[#7c7c7c]">
                        {sortConfig.direction}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Columns popover */}
        {showColumnsButton && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'columns' ? null : 'columns')}
              className="flex h-[28px] items-center gap-[8px] rounded-[8px] bg-[#f3f3f3] px-[8px] text-[14px] tracking-[0.28px] text-[#171717] transition-colors hover:bg-[#e8e8e8]"
            >
              <img alt="" src={figmaAssets.toolbar.columns} className="size-[16px]" />
              <span>Columns</span>
            </button>
            {openMenu === 'columns' && (
              <div className="shadow-menu-popover absolute right-0 top-[34px] z-30 w-[200px] rounded-[12px] bg-white p-[6px]">
                <div className="px-2 py-1 text-[11px] font-medium text-[#999999]">
                  Visible Columns
                </div>
                {columns.map((col) => (
                  <button
                    key={col.key}
                    type="button"
                    onClick={() => onToggleColumn?.(col.key)}
                    className="flex w-full items-center justify-between rounded-[8px] px-2 py-1.5 text-left text-[13px] text-[#383838] hover:bg-[#f5f5f5]"
                  >
                    <span>{col.label}</span>
                    <span
                      className={`flex size-4 items-center justify-center rounded-[4px] border ${
                        col.visible
                          ? 'border-[#171717] bg-[#171717] text-white'
                          : 'border-[#d4d4d4] bg-white'
                      }`}
                    >
                      {col.visible && <Check className="size-3" />}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* More actions */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'more' ? null : 'more')}
            title="More list actions"
            className="flex size-[28px] items-center justify-center rounded-[8px] bg-[#f3f3f3] text-[#171717] transition-colors hover:bg-[#e8e8e8]"
          >
            <MoreHorizontal className="size-[16px]" />
          </button>
          {openMenu === 'more' && (
            <div className="shadow-menu-popover absolute right-0 top-[34px] z-30 w-[190px] rounded-[12px] bg-white p-[6px]">
              {onImportClick && (
                <button
                  type="button"
                  onClick={() => {
                    onImportClick();
                    setOpenMenu(null);
                  }}
                  className="flex w-full items-center rounded-[8px] px-2 py-1.5 text-left text-[13px] text-[#383838] hover:bg-[#f5f5f5]"
                >
                  Import CSV / JSON
                </button>
              )}
              {onExportCsv && (
                <button
                  type="button"
                  onClick={() => {
                    onExportCsv();
                    setOpenMenu(null);
                  }}
                  className="flex w-full items-center rounded-[8px] px-2 py-1.5 text-left text-[13px] text-[#383838] hover:bg-[#f5f5f5]"
                >
                  Export CSV
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
