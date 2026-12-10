import React from 'react';
import { X, BarChart3, Users, Heart, Sparkles, TrendingUp, ShieldAlert, Award } from 'lucide-react';

export default function FamilyStatsModal({
  isOpen,
  onClose,
  members,
  unions,
}) {
  if (!isOpen) return null;

  const activeMembers = members.filter(m => !m.isDeleted);
  const total = activeMembers.length;
  const living = activeMembers.filter(m => m.isAlive).length;
  const deceased = total - living;
  const males = activeMembers.filter(m => m.gender === 'male').length;
  const females = activeMembers.filter(m => m.gender === 'female').length;

  const totalUnions = unions.length;
  const activeUnions = unions.filter(u => u.status === 'married' || u.status === 'partner').length;
  const divorcedUnions = unions.filter(u => u.status === 'divorced' || u.status === 'separated').length;

  // Generation counts (dynamic from Gen 1 up to max generation present)
  const genCounts = {};
  let maxGen = 0;
  activeMembers.forEach(m => {
    const g = m.generation || 1;
    genCounts[g] = (genCounts[g] || 0) + 1;
    if (g > maxGen) maxGen = g;
  });
  const generationList = maxGen > 0
    ? Array.from({ length: maxGen }, (_, i) => i + 1)
    : [];

  // Oldest & youngest
  const membersWithYears = activeMembers.filter(m => m.dateOfBirth?.year);
  const oldest = [...membersWithYears].sort((a, b) => a.dateOfBirth.year - b.dateOfBirth.year)[0];
  const youngest = [...membersWithYears].sort((a, b) => b.dateOfBirth.year - a.dateOfBirth.year)[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden text-slate-900 dark:text-slate-100 transition-colors">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <span className="text-xs uppercase font-bold tracking-wider text-indigo-300">Dynasty Analytics</span>
              <h3 className="text-lg font-bold text-white">Family Tree Statistics</h3>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 text-xs bg-white dark:bg-slate-900">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-4 gap-3">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-center">
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider block">Members</span>
              <span className="text-xl font-extrabold text-slate-900 dark:text-slate-100 block mt-1">{total}</span>
            </div>
            <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/40 text-center">
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider block">Living</span>
              <span className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300 block mt-1">{living}</span>
            </div>
            <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider block">Deceased</span>
              <span className="text-xl font-extrabold text-slate-700 dark:text-slate-300 block mt-1">{deceased}</span>
            </div>
            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900/40 text-center">
              <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold uppercase tracking-wider block">Unions</span>
              <span className="text-xl font-extrabold text-amber-700 dark:text-amber-300 block mt-1">{totalUnions}</span>
            </div>
          </div>

          {/* Demographics & Gender */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2">
              <span className="font-bold text-slate-700 dark:text-slate-300 block text-xs">Gender Distribution</span>
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-blue-600 dark:text-blue-400 font-semibold">Male: {males}</span>
                <span className="text-pink-600 dark:text-pink-400 font-semibold">Female: {females}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-pink-200 dark:bg-pink-950/60 overflow-hidden flex">
                <div
                  style={{ width: `${(males / Math.max(1, total)) * 100}%` }}
                  className="h-full bg-blue-500 rounded-l-full"
                />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2">
              <span className="font-bold text-slate-700 dark:text-slate-300 block text-xs">Union Status</span>
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Married: {activeUnions}</span>
                <span className="text-rose-600 dark:text-rose-400 font-semibold">Divorced: {divorcedUnions}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-rose-200 dark:bg-rose-950/60 overflow-hidden flex">
                <div
                  style={{ width: `${(activeUnions / Math.max(1, totalUnions)) * 100}%` }}
                  className="h-full bg-emerald-500 rounded-l-full"
                />
              </div>
            </div>
          </div>

          {/* Generations Breakdown */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700 dark:text-slate-300 block text-xs">
                Members by Generation ({generationList.length} Generations)
              </span>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {generationList.map(gen => {
                const count = genCounts[gen] || 0;
                const percentage = Math.round((count / Math.max(1, total)) * 100);
                return (
                  <div key={gen} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                      <span>Generation {gen}</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{count} members ({percentage}%)</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        style={{ width: `${percentage}%` }}
                        className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ancestor & Descendant Highlights */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            {oldest && (
              <div className="p-3 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/40 flex items-center gap-3">
                <Award className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold uppercase tracking-wider block">Founding Ancestor</span>
                  <p className="font-bold text-slate-800 dark:text-slate-200 text-xs truncate">{oldest.firstName} {oldest.lastName}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">Born {oldest.dateOfBirth?.year}</p>
                </div>
              </div>
            )}

            {youngest && (
              <div className="p-3 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/40 flex items-center gap-3">
                <Sparkles className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider block">Youngest Member</span>
                  <p className="font-bold text-slate-800 dark:text-slate-200 text-xs truncate">{youngest.firstName} {youngest.lastName}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">Born {youngest.dateOfBirth?.year}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-slate-800 text-white hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
