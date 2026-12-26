import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Heart, Sparkles, Plus, ChevronDown, ChevronUp, Focus } from 'lucide-react';
import { cn } from '../../utils/utils.js';
import MemberCardContent from './MemberCardContent.jsx';

function CoupleCardNode({ data, selected }) {
  const { partner1, partner2, union, direction, privacyMode, childCount = 0, isCollapsed = false } = data;
  if (!partner1 || !partner2) return null;

  const isVertical = direction !== 'horizontal';
  const isP1Male = partner1.gender === 'male';
  const isP2Male = partner2.gender === 'male';
  const isDivorced = union?.status === 'divorced' || union?.status === 'separated';

  const isP1Selected = data.selectedMemberId === partner1.id;
  const isP2Selected = data.selectedMemberId === partner2.id;
  const isUnionSelected = selected || data.selectedUnionId === union?.id;
  const canEdit = data.canEdit !== false;
  const highlightedIds = data.highlightedMemberIds;
  const isP1Highlighted = Boolean(highlightedIds?.has(partner1.id));
  const isP2Highlighted = Boolean(highlightedIds?.has(partner2.id));
  const isP1Focused = Boolean(data.focusMemberId && data.focusMemberId === partner1.id);
  const isP2Focused = Boolean(data.focusMemberId && data.focusMemberId === partner2.id);
  const isPathHighlighted = isP1Highlighted || isP2Highlighted;
  const isPathDimmed = Boolean(data.isPathDimmed);

  const handleSelectMember = (e, member) => {
    e.stopPropagation();
    data.onSelectMember?.(member);
  };

  const handleSelectUnion = (e) => {
    e.stopPropagation();
    if (union) {
      data.onSelectUnion?.(union);
    }
  };

  const handleQuickAdd = (e, member, mode) => {
    e.stopPropagation();
    if (canEdit) {
      data.onQuickAdd?.(member, mode, union);
    }
  };

  const handleToggleCollapse = (e) => {
    e.stopPropagation();
    if (union?.id) {
      data.onToggleCollapse?.(union.id);
    }
  };

  return (
    <div
      className={cn(
        'group/couple relative bg-white dark:bg-slate-900 rounded-2xl border transition-all duration-200 select-none hover:-translate-y-0.5',
        isVertical ? 'w-[500px]' : 'w-[250px]',
        'shadow-[0_3px_12px_rgba(0,0,0,0.05)] dark:shadow-[0_6px_24px_rgba(0,0,0,0.35)] hover:shadow-[0_12px_28px_rgba(0,0,0,0.09)] dark:hover:shadow-[0_12px_34px_rgba(0,0,0,0.55)]',
        isPathHighlighted
          ? 'border-amber-500 ring-4 ring-amber-400/35 shadow-amber-500/20'
          : (isP1Focused || isP2Focused)
            ? 'border-emerald-500 ring-4 ring-emerald-500/20 shadow-emerald-500/15'
            : isUnionSelected || isP1Selected || isP2Selected
              ? 'border-indigo-500 ring-2 ring-indigo-500/20 shadow-indigo-500/10'
              : 'border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700',
        isPathDimmed && 'opacity-35'
      )}
    >
      {/* Target Handles (per-partner so parent branches attach directly to the bloodline partner's side) */}
      <Handle
        type="target"
        id={partner1.id}
        position={isVertical ? Position.Top : Position.Left}
        style={isVertical ? { left: '25%' } : { top: '25%' }}
        className="!w-2.5 !h-2.5 !bg-slate-400 dark:!bg-slate-500 !border-2 !border-white dark:!border-slate-900 transition-transform group-hover/couple:scale-125"
      />
      <Handle
        type="target"
        id={partner2.id}
        position={isVertical ? Position.Top : Position.Left}
        style={isVertical ? { left: '75%' } : { top: '75%' }}
        className="!w-2.5 !h-2.5 !bg-slate-400 dark:!bg-slate-500 !border-2 !border-white dark:!border-slate-900 transition-transform group-hover/couple:scale-125"
      />
      <Handle
        type="target"
        id="top"
        position={isVertical ? Position.Top : Position.Left}
        style={
          isVertical
            ? { left: '50%', opacity: 0, pointerEvents: 'none' }
            : { top: '50%', opacity: 0, pointerEvents: 'none' }
        }
      />

      {/* Centered Bottom/Right Source Handle — children attach strictly to the exact center of the Couple Card */}
      <Handle
        type="source"
        id="bottom"
        position={isVertical ? Position.Bottom : Position.Right}
        style={isVertical ? { left: '50%' } : { top: '50%' }}
        className="!w-2.5 !h-2.5 !bg-indigo-500 !border-2 !border-white dark:!border-slate-900 transition-transform group-hover/couple:scale-125"
      />

      {/* Top Split Accent Bar */}
      {isVertical ? (
        <div className="h-1.5 w-full flex overflow-hidden rounded-t-2xl">
          <div
            className={cn(
              'w-1/2 h-full',
              isP1Male ? 'bg-gradient-to-r from-blue-400 to-indigo-500' : 'bg-gradient-to-r from-rose-400 to-pink-500'
            )}
          />
          <div
            className={cn(
              'w-1/2 h-full',
              isP2Male ? 'bg-gradient-to-r from-blue-400 to-indigo-500' : 'bg-gradient-to-r from-rose-400 to-pink-500'
            )}
          />
        </div>
      ) : (
        <div
          className={cn(
            'h-1.5 w-full rounded-t-2xl',
            isP1Male ? 'bg-gradient-to-r from-blue-400 to-indigo-500' : 'bg-gradient-to-r from-rose-400 to-pink-500'
          )}
        />
      )}

      {/* Attached Partner Halves */}
      <div className={cn('relative grid', isVertical ? 'grid-cols-2' : 'grid-cols-1')}>
        {/* Partner 1 Half */}
        <div
          onClick={(e) => handleSelectMember(e, partner1)}
          className={cn(
            'group/p1 relative cursor-pointer transition-colors',
            isVertical ? 'rounded-bl-2xl pr-2' : 'rounded-t-xl pb-2',
            !partner1.isAlive && 'bg-slate-50/70 dark:bg-slate-900/60',
            isP1Highlighted
              ? 'bg-amber-50/70 dark:bg-amber-950/25 ring-2 ring-inset ring-amber-400/70'
              : isP1Focused
                ? 'bg-emerald-50/60 dark:bg-emerald-950/25 ring-2 ring-inset ring-emerald-500/60'
                : isP1Selected
                  ? 'bg-indigo-50/60 dark:bg-indigo-950/25 ring-1 ring-inset ring-indigo-500/40'
                  : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/35'
          )}
        >
          <MemberCardContent member={partner1} privacyMode={privacyMode} compact />

          {isP1Focused && (
            <span className="absolute -top-3 left-3 z-20 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-[9px] font-bold shadow-md">
              <Focus className="w-2.5 h-2.5" />
              <span>Focused</span>
            </span>
          )}

          {/* Hover + Parent for Partner 1 */}
          {canEdit && (
            <button
              onClick={(e) => handleQuickAdd(e, partner1, 'parent')}
              title={`Add Parent for ${partner1.firstName}`}
              className={cn(
                'opacity-0 group-hover/p1:opacity-100 pointer-events-auto absolute w-6 h-6 rounded-full bg-slate-900 dark:bg-slate-800 border border-transparent dark:border-slate-700 text-white flex items-center justify-center hover:bg-indigo-600 hover:scale-110 shadow-md transition-all z-20',
                isVertical ? '-top-5 left-6' : 'top-2 -left-3'
              )}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Partner 2 Half */}
        <div
          onClick={(e) => handleSelectMember(e, partner2)}
          className={cn(
            'group/p2 relative cursor-pointer transition-colors',
            isVertical
              ? 'border-l border-slate-200/80 dark:border-slate-800 rounded-br-2xl pl-2'
              : 'border-t border-slate-200/80 dark:border-slate-800 rounded-b-2xl pt-2',
            !partner2.isAlive && 'bg-slate-50/70 dark:bg-slate-900/60',
            isP2Highlighted
              ? 'bg-amber-50/70 dark:bg-amber-950/25 ring-2 ring-inset ring-amber-400/70'
              : isP2Focused
                ? 'bg-emerald-50/60 dark:bg-emerald-950/25 ring-2 ring-inset ring-emerald-500/60'
                : isP2Selected
                  ? 'bg-indigo-50/60 dark:bg-indigo-950/25 ring-1 ring-inset ring-indigo-500/40'
                  : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/35'
          )}
        >
          {!isVertical && (
            <div
              className={cn(
                'h-1 w-full',
                isP2Male ? 'bg-gradient-to-r from-blue-400 to-indigo-500' : 'bg-gradient-to-r from-rose-400 to-pink-500'
              )}
            />
          )}
          <MemberCardContent member={partner2} privacyMode={privacyMode} compact />

          {isP2Focused && (
            <span className="absolute -top-3 right-3 z-20 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-[9px] font-bold shadow-md">
              <Focus className="w-2.5 h-2.5" />
              <span>Focused</span>
            </span>
          )}

          {/* Hover + Parent for Partner 2 */}
          {canEdit && (
            <button
              onClick={(e) => handleQuickAdd(e, partner2, 'parent')}
              title={`Add Parent for ${partner2.firstName}`}
              className={cn(
                'opacity-0 group-hover/p2:opacity-100 pointer-events-auto absolute w-6 h-6 rounded-full bg-slate-900 dark:bg-slate-800 border border-transparent dark:border-slate-700 text-white flex items-center justify-center hover:bg-indigo-600 hover:scale-110 shadow-md transition-all z-20',
                isVertical ? '-top-5 right-6' : 'bottom-2 -left-3'
              )}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Centered Seam Marriage / Union Heart Emblem */}
        <button
          onClick={handleSelectUnion}
          title={`${partner1.firstName} & ${partner2.firstName} (${isDivorced ? 'Divorced' : 'Married'}) — Click for union details`}
          className={cn(
            'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full flex items-center justify-center shadow-sm transition-all cursor-pointer border active:scale-90',
            isDivorced
              ? 'bg-rose-50 dark:bg-rose-950/90 border-rose-300 dark:border-rose-700 text-rose-600 dark:text-rose-400 hover:scale-110'
              : 'bg-amber-50 dark:bg-amber-950/90 border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-400 hover:scale-110',
            isUnionSelected && 'ring-2 ring-indigo-500'
          )}
        >
          {isDivorced ? (
            <div className="relative flex items-center justify-center">
              <Heart className="w-3.5 h-3.5 text-rose-500 stroke-[2.2]" />
              <div className="absolute w-4 h-0.5 bg-rose-600 rotate-45 rounded-full" />
            </div>
          ) : (
            <div className="relative flex items-center justify-center">
              <Heart className="w-3.5 h-3.5 text-amber-500 fill-amber-200/60 stroke-[2.2]" />
              <Sparkles className="w-2 h-2 text-amber-400 absolute -top-0.5 -right-0.5" />
            </div>
          )}
        </button>
      </div>

      {/* Collapsible Branch Badge (Bottom Center) */}
      {childCount > 0 && (
        <button
          onClick={handleToggleCollapse}
          title={isCollapsed ? 'Expand hidden children' : 'Collapse children branch'}
          className={cn(
            'absolute flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold shadow-sm transition-all border z-20',
            isVertical ? '-bottom-3 left-1/2 -translate-x-1/2' : 'top-1/2 -right-3 -translate-y-1/2',
            isCollapsed
              ? 'bg-indigo-600 text-white border-indigo-700 animate-pulse'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-300 opacity-0 group-hover/couple:opacity-100'
          )}
        >
          {isCollapsed ? (
            <>
              <ChevronDown className="w-2.5 h-2.5" />
              <span>+{childCount}</span>
            </>
          ) : (
            <ChevronUp className="w-2.5 h-2.5" />
          )}
        </button>
      )}

      {/* Floating Hover Quick-Add Child Button (Centered Below Couple) */}
      {canEdit && (
        <button
          onClick={(e) => handleQuickAdd(e, partner1, 'child')}
          title={`Add Child for ${partner1.firstName} & ${partner2.firstName}`}
          className={cn(
            'opacity-0 group-hover/couple:opacity-100 pointer-events-auto absolute w-6 h-6 rounded-full bg-slate-900 dark:bg-slate-800 border border-transparent dark:border-slate-700 text-white flex items-center justify-center hover:bg-emerald-600 hover:scale-110 shadow-md transition-all z-20',
            isVertical
              ? childCount > 0
                ? '-bottom-3.5 left-[calc(50%+36px)] -translate-x-1/2'
                : '-bottom-3.5 left-1/2 -translate-x-1/2'
              : childCount > 0
                ? 'top-[calc(50%+24px)] -right-3.5 -translate-y-1/2'
                : 'top-1/2 -right-3.5 -translate-y-1/2'
          )}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

export default memo(CoupleCardNode);
