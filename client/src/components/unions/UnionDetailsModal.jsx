import React from 'react';
import { X, Heart, Calendar, FileText, Users, AlertCircle } from 'lucide-react';
import { formatGenDate } from '../../utils/utils.js';

export default function UnionDetailsModal({
  union,
  allMembers,
  relationships,
  isOpen,
  onClose,
}) {
  if (!isOpen || !union) return null;

  const partner1 = allMembers.find(m => m.id === union.partner1Id);
  const partner2 = allMembers.find(m => m.id === union.partner2Id);
  const isDivorced = union.status === 'divorced' || union.status === 'separated';

  // Find children of this union
  const children = relationships
    .filter(r => r.unionId === union.id)
    .map(r => {
      const child = allMembers.find(m => m.id === r.childId);
      return child ? { ...child, relationType: r.relationshipType } : null;
    })
    .filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden text-slate-900 dark:text-slate-100 transition-colors">
        {/* Header with gradient */}
        <div className={`p-6 text-white relative ${isDivorced ? 'bg-gradient-to-r from-rose-900 via-slate-900 to-rose-900' : 'bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700'}`}>
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner">
              <Heart className="w-6 h-6 text-white fill-white/20" />
            </div>
            <div>
              <span className="text-xs uppercase font-bold tracking-wider text-white/80">Family Union Record</span>
              <h3 className="text-lg font-extrabold text-white">
                {partner1?.firstName} & {partner2?.firstName}
              </h3>
            </div>
          </div>
        </div>

        {/* Content body */}
        <div className="p-6 space-y-6 bg-white dark:bg-slate-900">
          {/* Partners Pair Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center gap-3">
              {partner1?.profileImage ? (
                <img src={partner1.profileImage} alt="" className="w-10 h-10 rounded-xl object-cover shrink-0" />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold flex items-center justify-center shrink-0">
                  {partner1?.firstName?.[0]}
                </div>
              )}
              <div className="min-w-0">
                <p className="font-semibold text-xs text-slate-800 dark:text-slate-200 truncate">{partner1?.firstName} {partner1?.lastName}</p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 capitalize">{partner1?.gender}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center gap-3">
              {partner2?.profileImage ? (
                <img src={partner2.profileImage} alt="" className="w-10 h-10 rounded-xl object-cover shrink-0" />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-pink-100 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 font-bold flex items-center justify-center shrink-0">
                  {partner2?.firstName?.[0]}
                </div>
              )}
              <div className="min-w-0">
                <p className="font-semibold text-xs text-slate-800 dark:text-slate-200 truncate">{partner2?.firstName} {partner2?.lastName}</p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 capitalize">{partner2?.gender}</p>
              </div>
            </div>
          </div>

          {/* Dates & Status Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <span className="text-slate-400 dark:text-slate-500 block mb-1">Union Status</span>
              <span className={`font-semibold capitalize px-2 py-0.5 rounded text-[11px] inline-block ${isDivorced ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300' : 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'}`}>
                {union.status}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <span className="text-slate-400 dark:text-slate-500 block mb-1">Marriage Date</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                {formatGenDate(union.marriageDate)}
              </span>
            </div>

            {isDivorced && union.divorceDate && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/60 col-span-2">
                <span className="text-rose-500 dark:text-rose-400 block mb-1 font-medium">Divorce / Dissolution Date</span>
                <span className="font-semibold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-rose-400" />
                  {formatGenDate(union.divorceDate)}
                </span>
              </div>
            )}
          </div>

          {/* Children of this Union */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> Children of this Union ({children.length})
              </h4>
            </div>

            {children.length > 0 ? (
              <div className="space-y-2">
                {children.map(child => (
                  <div key={child.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{child.firstName} {child.lastName}</span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded capitalize ${child.relationType === 'adoptive' ? 'bg-purple-100 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'}`}>
                      {child.relationType} child
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 dark:text-slate-500 italic">No registered children from this union.</p>
            )}
          </div>

          {/* Historical Notes */}
          {union.notes && (
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" /> Notes & History
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800 leading-relaxed">
                {union.notes}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-slate-800 text-white hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
}
