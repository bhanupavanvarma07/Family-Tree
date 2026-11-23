import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Heart, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '../../utils/utils.js';

function UnionNode({ data, selected }) {
  const isDivorced = data.status === 'divorced' || data.status === 'separated';
  const isVertical = data.direction !== 'horizontal';
  const hasChildren = data.childCount > 0;

  const handleToggleCollapse = (e) => {
    e.stopPropagation();
    if (data.onToggleCollapse) {
      data.onToggleCollapse(data.id);
    }
  };

  return (
    <div
      title={`${data.partner1Name} & ${data.partner2Name} (${isDivorced ? 'Divorced' : 'Married'}) - Click for details`}
      className={cn(
        "group relative w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer shadow-md select-none",
        isDivorced
          ? "bg-rose-50 dark:bg-rose-950/50 border-2 border-rose-300 dark:border-rose-700/80 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 hover:scale-110"
          : "bg-amber-50 dark:bg-amber-950/50 border-2 border-amber-300 dark:border-amber-700/80 text-amber-600 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/50 hover:scale-110",
        selected && "ring-2 ring-indigo-500 ring-offset-2 scale-110"
      )}
    >
      {/* Handles to connect partners */}
      <Handle
        type="target"
        position={isVertical ? Position.Top : Position.Left}
        className="!w-2 !h-2 !bg-amber-500 !border-white dark:!border-slate-900"
      />
      <Handle
        type="source"
        position={isVertical ? Position.Bottom : Position.Right}
        className="!w-2 !h-2 !bg-amber-500 !border-white dark:!border-slate-900"
      />

      {isDivorced ? (
        <div className="relative flex items-center justify-center">
          <Heart className="w-4 h-4 text-rose-500 stroke-[2.2]" />
          <div className="absolute w-5 h-0.5 bg-rose-600 rotate-45 rounded-full" />
        </div>
      ) : (
        <div className="relative flex items-center justify-center">
          <Heart className="w-4 h-4 text-amber-500 fill-amber-200/50 stroke-[2.2]" />
          <Sparkles className="w-2.5 h-2.5 text-amber-400 absolute -top-1 -right-1" />
        </div>
      )}

      {/* Collapsible toggle badge if union has children */}
      {hasChildren && (
        <button
          onClick={handleToggleCollapse}
          title={data.isCollapsed ? "Expand hidden children" : "Collapse children branch"}
          className={cn(
            "absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold shadow-sm transition-all border",
            data.isCollapsed
              ? "bg-indigo-600 text-white border-indigo-700 animate-pulse"
              : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
          )}
        >
          {data.isCollapsed ? (
            <>
              <ChevronDown className="w-2.5 h-2.5" />
              <span>+{data.childCount}</span>
            </>
          ) : (
            <ChevronUp className="w-2.5 h-2.5" />
          )}
        </button>
      )}

      {/* Floating tooltip on hover */}
      <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 hidden group-hover:flex items-center gap-1 bg-slate-900 dark:bg-slate-800 border border-transparent dark:border-slate-700 text-white px-2 py-0.5 rounded-md shadow-md text-[10px] font-medium whitespace-nowrap z-20 pointer-events-none">
        <span>{isDivorced ? 'Divorced' : 'Married'}</span>
      </div>
    </div>
  );
}

export default memo(UnionNode);
