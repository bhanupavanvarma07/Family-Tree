import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Plus, ChevronDown, ChevronUp, Focus } from 'lucide-react';
import { cn } from '../../utils/utils.js';
import MemberCardContent from './MemberCardContent.jsx';

function MemberCardNode({ data, selected }) {
  const isMale = data.gender === 'male';
  const isDeceased = !data.isAlive;
  const isVertical = data.direction !== 'horizontal';
  const isMemberSelected = selected || data.selectedMemberId === data.id;
  const canEdit = data.canEdit !== false;
  const isPathHighlighted = Boolean(data.isPathHighlighted);
  const isPathDimmed = Boolean(data.isPathDimmed);
  const isFocusedAnchor = Boolean(data.focusMemberId && data.focusMemberId === data.id);

  const handleQuickAddClick = (e, mode) => {
    e.stopPropagation();
    if (data.onQuickAdd && canEdit) {
      data.onQuickAdd(data, mode);
    }
  };

  const handleToggleCollapse = (e) => {
    e.stopPropagation();
    if (data.onToggleCollapse) {
      data.onToggleCollapse(data.id);
    }
  };

  return (
    <div
      className={cn(
        'group relative w-[250px] bg-white dark:bg-slate-900 rounded-2xl border transition-all duration-200 cursor-pointer select-none hover:-translate-y-0.5 active:scale-[0.99]',
        'shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] hover:shadow-[0_10px_25px_rgba(0,0,0,0.08)] dark:hover:shadow-[0_10px_30px_rgba(0,0,0,0.5)]',
        isPathHighlighted
          ? 'border-amber-500 ring-4 ring-amber-400/35 shadow-amber-500/20'
          : isFocusedAnchor
            ? 'border-emerald-500 ring-4 ring-emerald-500/25 shadow-emerald-500/20'
            : isMemberSelected
              ? 'border-indigo-600 ring-2 ring-indigo-500/20 shadow-indigo-500/10'
              : 'border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700',
        isPathDimmed && 'opacity-35',
        isDeceased && 'bg-slate-50/70 dark:bg-slate-900/60'
      )}
    >
      {/* React Flow Connection Handles */}
      <Handle
        type="target"
        id="top"
        position={isVertical ? Position.Top : Position.Left}
        className="!w-2.5 !h-2.5 !bg-slate-400 dark:!bg-slate-500 !border-2 !border-white dark:!border-slate-900 transition-transform group-hover:scale-125"
      />
      <Handle
        type="source"
        id="bottom"
        position={isVertical ? Position.Bottom : Position.Right}
        className="!w-2.5 !h-2.5 !bg-indigo-500 !border-2 !border-white dark:!border-slate-900 transition-transform group-hover:scale-125"
      />

      {/* Top accent line by gender */}
      <div
        className={cn(
          'h-1.5 w-full rounded-t-2xl',
          isMale
            ? 'bg-gradient-to-r from-blue-400 to-indigo-500'
            : 'bg-gradient-to-r from-rose-400 to-pink-500'
        )}
      />

      <MemberCardContent member={data} privacyMode={data.privacyMode} />

      {/* Active Focus Anchor Badge */}
      {isFocusedAnchor && (
        <span className="absolute -top-2.5 right-3 z-20 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-[9px] font-bold shadow-md">
          <Focus className="w-2.5 h-2.5" />
          <span>Focused</span>
        </span>
      )}

      {/* Single-Parent Collapsible Indicator */}
      {data.hasSingleParentChildren && (
        <button
          onClick={handleToggleCollapse}
          title={data.isCollapsed ? 'Expand hidden children' : 'Collapse children branch'}
          className={cn(
            'absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold shadow-sm transition-all border z-10',
            data.isCollapsed
              ? 'bg-indigo-600 text-white border-indigo-700 animate-pulse'
              : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-300 opacity-0 group-hover:opacity-100'
          )}
        >
          {data.isCollapsed ? (
            <>
              <ChevronDown className="w-3 h-3 text-white" />
              <span>{data.childCount} hidden</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3 h-3" />
              <span>Collapse</span>
            </>
          )}
        </button>
      )}

      {/* Floating Hover Quick-Add Buttons (Hidden in Read-Only Viewer Mode) */}
      {canEdit && (
        <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
          {/* + Add Parent button on Top */}
          <button
            onClick={(e) => handleQuickAddClick(e, 'parent')}
            title="Add Parent"
            className="pointer-events-auto absolute -top-3.5 left-6 w-6 h-6 rounded-full bg-slate-900 dark:bg-slate-800 border border-transparent dark:border-slate-700 text-white flex items-center justify-center hover:bg-indigo-600 hover:scale-110 shadow-md text-[11px] transition-transform"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          {/* + Add Partner button on Right (converts this card into an attached couple card) */}
          <button
            onClick={(e) => handleQuickAddClick(e, 'partner')}
            title="Add Partner (Attach Couple)"
            className="pointer-events-auto absolute top-1/2 -right-3 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-900 dark:bg-slate-800 border border-transparent dark:border-slate-700 text-white flex items-center justify-center hover:bg-rose-600 hover:scale-110 shadow-md text-[11px] transition-transform"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          {/* + Add Child button on Bottom */}
          <button
            onClick={(e) => handleQuickAddClick(e, 'child')}
            title="Add Child"
            className="pointer-events-auto absolute -bottom-3.5 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-slate-900 dark:bg-slate-800 border border-transparent dark:border-slate-700 text-white flex items-center justify-center hover:bg-emerald-600 hover:scale-110 shadow-md text-[11px] transition-transform"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default memo(MemberCardNode);
