import { useState } from 'react';
import { Check, Download, Trash2 } from 'lucide-react';

export interface TableColumn<T> {
  key: string;
  label: string;
  align?: 'left' | 'right';
  widthClass?: string;
  visible: boolean;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T extends { id: string }> {
  rows: T[];
  columns: TableColumn<T>[];
  pageSize: 20 | 50 | 100;
  statusOptions?: string[];
  onChangePageSize: (size: 20 | 50 | 100) => void;
  onRowClick: (row: T) => void;
  onDeleteSelected?: (ids: string[]) => void;
  onBulkStatusChange?: (ids: string[], status: string) => void;
  onExportSelected?: (ids: string[]) => void;
}

export function DataTable<T extends { id: string }>({
  rows,
  columns,
  pageSize,
  statusOptions = [],
  onChangePageSize,
  onRowClick,
  onDeleteSelected,
  onBulkStatusChange,
  onExportSelected,
}: DataTableProps<T>) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pageIndex, setPageIndex] = useState(0);

  const visibleCols = columns.filter((c) => c.visible);
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePageIndex = Math.min(pageIndex, totalPages - 1);
  const pagedRows = rows.slice(
    safePageIndex * pageSize,
    safePageIndex * pageSize + pageSize
  );

  const allSelected =
    pagedRows.length > 0 && pagedRows.every((r) => selectedIds.includes(r.id));

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(pagedRows.map((r) => r.id));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between">
      <div className="flex-1 overflow-auto px-[20px]">
        <div className="mb-[4px] flex min-w-[760px] items-center gap-[16px] rounded-[8px] bg-[#f3f3f3] p-[8px]">
          <button
            type="button"
            onClick={toggleAll}
            aria-label="Select all rows"
            className={`flex size-[14px] shrink-0 items-center justify-center rounded-[4px] border ${
              allSelected
                ? 'border-[#171717] bg-[#171717] text-white'
                : 'border-[#999999] bg-white'
            }`}
          >
            {allSelected && <Check className="size-2.5" strokeWidth={3} />}
          </button>

          {visibleCols.map((col) => (
            <div
              key={col.key}
              className={`${col.widthClass ?? 'flex-1'} min-w-0 text-[13px] leading-[17.55px] tracking-[0.26px] text-[#7c7c7c] ${
                col.align === 'right' ? 'text-right' : 'text-left'
              }`}
            >
              {col.label}
            </div>
          ))}
        </div>

        {/* Rows */}
        <div className="flex min-w-[760px] flex-col">
          {pagedRows.map((row) => {
            const isSelected = selectedIds.includes(row.id);
            return (
              <div
                key={row.id}
                onClick={() => onRowClick(row)}
                className={`group flex h-[40px] cursor-pointer items-center gap-[16px] rounded-[8px] px-[8px] transition-colors ${
                  isSelected ? 'bg-[#f5f5f5]' : 'hover:bg-[#fafafa]'
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleOne(row.id);
                  }}
                  aria-label="Select row"
                  className={`flex size-[14px] shrink-0 items-center justify-center rounded-[4px] border ${
                    isSelected
                      ? 'border-[#171717] bg-[#171717] text-white'
                      : 'border-[#999999] bg-white'
                  }`}
                >
                  {isSelected && <Check className="size-2.5" strokeWidth={3} />}
                </button>

                {visibleCols.map((col) => (
                  <div
                    key={col.key}
                    className={`${col.widthClass ?? 'flex-1'} min-w-0 truncate text-[14px] leading-[18.9px] tracking-[0.28px] text-[#383838] ${
                      col.align === 'right' ? 'flex justify-end text-right' : 'text-left'
                    }`}
                  >
                    {col.render(row)}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#ededed] px-[20px] py-[8px]">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex h-[28px] items-center rounded-[8px] bg-[#f3f3f3] p-[1px]">
            {([20, 50, 100] as const).map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => {
                  onChangePageSize(size);
                  setPageIndex(0);
                }}
                className={`h-[26px] rounded-[7px] px-[8px] text-[13px] tracking-[0.26px] transition-all ${
                  pageSize === size
                    ? 'bg-white text-[#171717] shadow-segmented-thumb'
                    : 'text-[#7c7c7c] hover:text-[#171717]'
                }`}
              >
                {size}
              </button>
            ))}
          </div>

          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {statusOptions.length > 0 && onBulkStatusChange && (
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (!e.target.value) return;
                    onBulkStatusChange(selectedIds, e.target.value);
                    setSelectedIds([]);
                    e.target.value = '';
                  }}
                  className="h-[28px] rounded-[8px] border border-[#e2e2e2] bg-white px-2 text-[12px] font-medium text-[#171717]"
                >
                  <option value="">Set status ({selectedIds.length})...</option>
                  {statusOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              )}
              {onExportSelected && (
                <button
                  type="button"
                  onClick={() => onExportSelected(selectedIds)}
                  className="flex h-[28px] items-center gap-1 rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[12px] font-medium text-[#171717] hover:bg-[#f8f8f8]"
                >
                  <Download className="size-3.5" />
                  <span>Export ({selectedIds.length})</span>
                </button>
              )}
              {onDeleteSelected && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteSelected(selectedIds);
                    setSelectedIds([]);
                  }}
                  className="flex h-[28px] items-center gap-1.5 rounded-[8px] border border-[#e2e2e2] bg-white px-2.5 text-[12px] font-medium text-[#171717] hover:bg-[#f8f8f8]"
                >
                  <Trash2 className="size-3.5" />
                  <span>Delete ({selectedIds.length})</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 text-[14px] leading-[18.9px] tracking-[0.28px] text-[#7c7c7c]">
          {totalPages > 1 && (
            <button
              type="button"
              disabled={safePageIndex === 0}
              onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
              className="rounded px-1.5 py-0.5 text-[12px] hover:bg-[#f3f3f3] disabled:opacity-40"
            >
              Prev
            </button>
          )}
          <span>
            {safePageIndex + 1} of {totalPages}
          </span>
          {totalPages > 1 && (
            <button
              type="button"
              disabled={safePageIndex >= totalPages - 1}
              onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
              className="rounded px-1.5 py-0.5 text-[12px] hover:bg-[#f3f3f3] disabled:opacity-40"
            >
              Next
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
