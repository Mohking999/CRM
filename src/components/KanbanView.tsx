import { useState } from 'react';
import { Plus } from 'lucide-react';

export interface KanbanCardItem {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  badge?: string;
}

export interface KanbanColumn {
  key: string;
  label: string;
  items: KanbanCardItem[];
}

interface KanbanViewProps {
  columns: KanbanColumn[];
  onCardClick: (id: string) => void;
  onAddInColumn: (columnKey: string) => void;
  onMoveCard?: (id: string, targetColumnKey: string) => void;
}

export function KanbanView({
  columns,
  onCardClick,
  onAddInColumn,
  onMoveCard,
}: KanbanViewProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  return (
    <div className="flex min-h-0 flex-1 gap-[12px] overflow-x-auto px-[20px] pb-[20px]">
      {columns.map((col) => {
        const isOver = dragOverCol === col.key;
        return (
          <div
            key={col.key}
            onDragOver={(e) => {
              if (!onMoveCard) return;
              e.preventDefault();
              setDragOverCol(col.key);
            }}
            onDragLeave={() => {
              if (dragOverCol === col.key) setDragOverCol(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setDragOverCol(null);
              if (draggingId && onMoveCard && col.key !== 'All') {
                onMoveCard(draggingId, col.key);
              }
              setDraggingId(null);
            }}
            className={`flex w-[272px] shrink-0 flex-col rounded-[10px] border p-[10px] transition-colors ${
              isOver
                ? 'border-[#171717] bg-[#efefef]'
                : 'border-[#ededed] bg-[#f8f8f8]'
            }`}
          >
            <div className="mb-[10px] flex items-center justify-between px-[4px]">
              <div className="flex items-center gap-[6px]">
                <span className="text-[13px] font-medium text-[#171717]">{col.label}</span>
                <span className="rounded-full bg-[#ededed] px-[6px] py-[1px] text-[11px] font-medium text-[#525252]">
                  {col.items.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onAddInColumn(col.key)}
                title={`Add ${col.label}`}
                className="flex size-[22px] items-center justify-center rounded-[6px] text-[#7c7c7c] hover:bg-[#ededed] hover:text-[#171717]"
              >
                <Plus className="size-3.5" />
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-[8px] overflow-y-auto">
              {col.items.length === 0 ? (
                <div className="flex h-[72px] items-center justify-center rounded-[8px] border border-dashed border-[#e2e2e2] text-[12px] text-[#999999]">
                  {isOver ? 'Drop here' : 'No items'}
                </div>
              ) : (
                col.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    draggable={Boolean(onMoveCard && col.key !== 'All')}
                    onDragStart={() => setDraggingId(item.id)}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDragOverCol(null);
                    }}
                    onClick={() => onCardClick(item.id)}
                    className="flex flex-col gap-[6px] rounded-[8px] border border-[#ededed] bg-white p-[12px] text-left transition-shadow hover:shadow-sm"
                  >
                    <span className="text-[13px] font-medium text-[#0f0f0f]">
                      {item.title}
                    </span>
                    {item.subtitle && (
                      <span className="truncate text-[12px] text-[#525252]">
                        {item.subtitle}
                      </span>
                    )}
                    {(item.meta || item.badge) && (
                      <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
                        {item.badge ? (
                          <span className="rounded-[4px] bg-[#f3f3f3] px-1.5 py-0.5 font-medium text-[#525252]">
                            {item.badge}
                          </span>
                        ) : (
                          <span />
                        )}
                        {item.meta && <span className="text-[#999999]">{item.meta}</span>}
                      </div>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
