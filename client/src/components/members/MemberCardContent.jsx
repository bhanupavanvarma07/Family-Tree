import React from 'react';
import { CheckCircle2, Sparkles, Briefcase, Lock } from 'lucide-react';
import { formatLifespan, formatChildOrder, cn } from '../../utils/utils.js';

/**
 * Shared profile body used inside both single MemberCardNode and combined CoupleCardNode.
 */
export default function MemberCardContent({ member, privacyMode, compact = false }) {
  const isMale = member.gender === 'male';
  const isDeceased = !member.isAlive;
  const isClaimed = Boolean(member.userId);
  const isPrivacyActive = privacyMode === 'viewer' && member.isAlive;

  const lifespan = isPrivacyActive
    ? 'Living Individual'
    : formatLifespan(member.dateOfBirth, member.dateOfDeath, member.isAlive);

  return (
    <div className={cn('flex flex-col justify-between h-full', compact ? 'p-3' : 'p-3.5')}>
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Avatar with fallback */}
        <div className="relative shrink-0">
          {member.profileImage ? (
            <img
              src={member.profileImage}
              alt={member.firstName}
              className={cn(
                'w-11 h-11 sm:w-12 sm:h-12 rounded-xl object-cover border border-slate-100 dark:border-slate-800 shadow-sm',
                isDeceased && 'grayscale contrast-125'
              )}
              onError={(e) => {
                e.target.style.display = 'none';
                if (e.target.nextSibling) {
                  e.target.nextSibling.style.display = 'flex';
                }
              }}
            />
          ) : null}
          <div
            className={cn(
              'w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center font-bold text-sm shadow-sm',
              member.profileImage ? 'hidden' : 'flex',
              isMale
                ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/40'
                : 'bg-pink-50 dark:bg-pink-950/40 text-pink-600 dark:text-pink-400 border border-pink-100 dark:border-pink-900/40',
              isDeceased &&
                'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
            )}
          >
            {member.firstName?.[0]}
            {member.lastName?.[0]}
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
              {member.firstName} {member.lastName}
            </h3>
          </div>

          <p
            className={cn(
              'text-[11px] font-medium truncate mt-0.5',
              isPrivacyActive
                ? 'text-amber-600 dark:text-amber-400 flex items-center gap-1'
                : 'text-slate-500 dark:text-slate-400'
            )}
          >
            {isPrivacyActive && <Lock className="w-2.5 h-2.5 shrink-0" />}
            {lifespan}
          </p>

          {member.occupation && !isPrivacyActive && (
            <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate flex items-center gap-1 mt-0.5">
              <Briefcase className="w-2.5 h-2.5 shrink-0" />
              <span className="truncate">{member.occupation}</span>
            </p>
          )}
        </div>
      </div>

      {/* Badges footer */}
      <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[10px]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-slate-400 dark:text-slate-500 font-medium shrink-0">
            Gen {member.generation || 1}
          </span>
          {member.birthOrder && (
            <span className="px-1.5 py-0.2 rounded-md bg-indigo-50 dark:bg-indigo-950/60 font-bold text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/70 text-[9px] tracking-tight truncate">
              {formatChildOrder(member.birthOrder, member.gender)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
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
  );
}
