import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { User, CheckCircle2, Plus, Sparkles, MapPin, Briefcase, ChevronDown, ChevronUp, Lock } from 'lucide-react';
import { formatLifespan, formatChildOrder, cn } from '../../utils/utils.js';

function MemberCardNode({ data, selected }) {
  const isMale = data.gender === 'male';
  const isDeceased = !data.isAlive;
  const isClaimed = Boolean(data.userId);
  const isVertical = data.direction !== 'horizontal';
  const isPrivacyActive = data.privacyMode === 'viewer' && data.isAlive;

  const lifespan = isPrivacyActive
    ? "Living Individual"
    : formatLifespan(data.dateOfBirth, data.dateOfDeath, data.isAlive);

  const handleQuickAddClick = (e, mode) => {
    e.stopPropagation();
    if (data.onQuickAdd) {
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
        "group relative w-[250px] bg-white dark:bg-slate-900 rounded-2xl border transition-all duration-200 cursor-pointer select-none",
        "shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] hover:shadow-[0_10px_25px_rgba(0,0,0,0.08)] dark:hover:shadow-[0_10px_30px_rgba(0,0,0,0.5)]",
        selected
          ? "border-indigo-600 ring-2 ring-indigo-500/20 shadow-indigo-500/10"
          : "border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700",
        isDeceased && "bg-slate-50/70 dark:bg-slate-900/60"
      )}
    >
      {/* React Flow Connection Handles */}
      <Handle
        type="target"
        position={isVertical ? Position.Top : Position.Left}
        className="!w-2.5 !h-2.5 !bg-slate-400 dark:!bg-slate-500 !border-2 !border-white dark:!border-slate-900 transition-transform group-hover:scale-125"
      />
      <Handle
        type="source"
        position={isVertical ? Position.Bottom : Position.Right}
        className="!w-2.5 !h-2.5 !bg-indigo-500 !border-2 !border-white dark:!border-slate-900 transition-transform group-hover:scale-125"
      />
      <Handle
        type="source"
        id="left"
        position={Position.Left}
        className="!w-2 !h-2 !bg-slate-400 !border-white opacity-0"
      />
      <Handle
        type="source"
        id="right"
        position={Position.Right}
        className="!w-2 !h-2 !bg-slate-400 !border-white opacity-0"
      />

      {/* Top accent line by gender */}
      <div
        className={cn(
          "h-1.5 w-full rounded-t-2xl",
          isMale
            ? "bg-gradient-to-r from-blue-400 to-indigo-500"
            : "bg-gradient-to-r from-rose-400 to-pink-500"
        )}
      />

      <div className="p-3.5">
        <div className="flex items-center gap-3">
          {/* Avatar with fallback */}
          <div className="relative shrink-0">
            {data.profileImage ? (
              <img
                src={data.profileImage}
                alt={data.firstName}
                className={cn(
                  "w-12 h-12 rounded-xl object-cover border border-slate-100 dark:border-slate-800 shadow-sm",
                  isDeceased && "grayscale contrast-125"
                )}
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
            ) : null}
            <div
              className={cn(
                "w-12 h-12 rounded-xl flex items-center justify-center font-bold text-sm shadow-sm",
                data.profileImage ? "hidden" : "flex",
                isMale
                  ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/40"
                  : "bg-pink-50 dark:bg-pink-950/40 text-pink-600 dark:text-pink-400 border border-pink-100 dark:border-pink-900/40",
                isDeceased && "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700"
              )}
            >
              {data.firstName?.[0]}
              {data.lastName?.[0]}
            </div>

            {/* Claimed / Verified Badge */}
            {isClaimed && (
              <div
                title="Claimed & Verified Profile (You)"
                className="absolute -bottom-1 -right-1 bg-emerald-500 text-white rounded-full p-0.5 shadow-sm border border-white dark:border-slate-900"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
            )}
          </div>

          {/* Name & Lifespan */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100 text-sm truncate leading-snug">
                {data.firstName} {data.lastName}
              </h3>
            </div>

            <p className={cn(
              "text-[11px] font-medium truncate mt-0.5",
              isPrivacyActive ? "text-amber-600 dark:text-amber-400 flex items-center gap-1" : "text-slate-500 dark:text-slate-400"
            )}>
              {isPrivacyActive && <Lock className="w-2.5 h-2.5 shrink-0" />}
              {lifespan}
            </p>

            {data.occupation && !isPrivacyActive && (
              <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate flex items-center gap-1 mt-0.5">
                <Briefcase className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate">{data.occupation}</span>
              </p>
            )}
          </div>
        </div>

        {/* Badges footer */}
        <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[10px]">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 dark:text-slate-500 font-medium">Gen {data.generation || 1}</span>
            {data.birthOrder && (
              <span className="px-1.5 py-0.2 rounded-md bg-indigo-50 dark:bg-indigo-950/60 font-bold text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/70 text-[9px] tracking-tight">
                {formatChildOrder(data.birthOrder, data.gender)}
              </span>
            )}
          </div>
          
          <div className="flex items-center gap-1">
            {isDeceased ? (
              <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-medium">
                Deceased
              </span>
            ) : (
              <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 font-medium">
                Living
              </span>
            )}
            {isClaimed && (
              <span className="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-0.5">
                <Sparkles className="w-2.5 h-2.5" /> You
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Single-Parent Collapsible Indicator */}
      {data.hasSingleParentChildren && (
        <button
          onClick={handleToggleCollapse}
          title={data.isCollapsed ? "Expand hidden children" : "Collapse children branch"}
          className={cn(
            "absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold shadow-sm transition-all border",
            data.isCollapsed
              ? "bg-indigo-600 text-white border-indigo-700 animate-pulse"
              : "bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-300 opacity-0 group-hover:opacity-100"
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

      {/* Floating Hover Quick-Add Buttons */}
      <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
        {/* + Add Parent button on Top */}
        <button
          onClick={(e) => handleQuickAddClick(e, 'parent')}
          title="Add Parent"
          className="pointer-events-auto absolute -top-3.5 left-6 w-6 h-6 rounded-full bg-slate-900 dark:bg-slate-800 border border-transparent dark:border-slate-700 text-white flex items-center justify-center hover:bg-indigo-600 hover:scale-110 shadow-md text-[11px] transition-transform"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>

        {/* + Add Partner button on Right */}
        <button
          onClick={(e) => handleQuickAddClick(e, 'partner')}
          title="Add Partner"
          className="pointer-events-auto absolute top-1/2 -right-3 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-900 dark:bg-slate-800 border border-transparent dark:border-slate-700 text-white flex items-center justify-center hover:bg-rose-600 hover:scale-110 shadow-md text-[11px] transition-transform"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>

        {/* + Add Child button on Bottom */}
        <button
          onClick={(e) => handleQuickAddClick(e, 'child')}
          title="Add Child"
          className="pointer-events-auto absolute -bottom-3.5 right-6 w-6 h-6 rounded-full bg-slate-900 dark:bg-slate-800 border border-transparent dark:border-slate-700 text-white flex items-center justify-center hover:bg-emerald-600 hover:scale-110 shadow-md text-[11px] transition-transform"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export default memo(MemberCardNode);
