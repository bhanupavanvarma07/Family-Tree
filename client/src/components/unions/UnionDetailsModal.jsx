import React, { useState, useEffect } from 'react';
import {
  X,
  Heart,
  Calendar,
  FileText,
  Users,
  Edit3,
  Save,
  Unlink,
  AlertTriangle,
} from 'lucide-react';
import { formatGenDate } from '../../utils/utils.js';

export default function UnionDetailsModal({
  union,
  allMembers,
  relationships,
  isOpen,
  onClose,
  onUpdateUnion,
  onDeleteUnion,
  canEdit = true,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [showUnlinkConfirm, setShowUnlinkConfirm] = useState(false);
  const [status, setStatus] = useState('married');
  const [marriageYear, setMarriageYear] = useState('');
  const [marriageMonth, setMarriageMonth] = useState('');
  const [marriageDay, setMarriageDay] = useState('');
  const [marriageApprox, setMarriageApprox] = useState(false);
  const [divorceYear, setDivorceYear] = useState('');
  const [divorceMonth, setDivorceMonth] = useState('');
  const [divorceDay, setDivorceDay] = useState('');
  const [notes, setNotes] = useState('');
  const [keepParentId, setKeepParentId] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (union && isOpen) {
      setIsEditing(false);
      setShowUnlinkConfirm(false);
      setStatus(union.status || 'married');
      setMarriageYear(union.marriageDate?.year || '');
      setMarriageMonth(union.marriageDate?.month || '');
      setMarriageDay(union.marriageDate?.day || '');
      setMarriageApprox(Boolean(union.marriageDate?.isApproximated));
      setDivorceYear(union.divorceDate?.year || '');
      setDivorceMonth(union.divorceDate?.month || '');
      setDivorceDay(union.divorceDate?.day || '');
      setNotes(union.notes || '');
      setKeepParentId(union.partner1Id || '');
    }
  }, [union, isOpen]);

  if (!isOpen || !union) return null;

  const partner1 = allMembers.find(m => m.id === union.partner1Id);
  const partner2 = allMembers.find(m => m.id === union.partner2Id);
  const currentStatus = isEditing ? status : union.status;
  const isDivorced = currentStatus === 'divorced' || currentStatus === 'separated';

  // Find children of this union
  const children = relationships
    .filter(r => r.unionId === union.id)
    .map(r => {
      const child = allMembers.find(m => m.id === r.childId && !m.isDeleted);
      return child ? { ...child, relationType: r.relationshipType } : null;
    })
    .filter(Boolean);

  const buildDateObj = (y, m, d, approx = false) => {
    if (!y) return null;
    return {
      year: parseInt(y, 10),
      month: m ? parseInt(m, 10) : null,
      day: d ? parseInt(d, 10) : null,
      isApproximated: Boolean(approx),
    };
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!onUpdateUnion) return;
    setIsSaving(true);
    try {
      const payload = {
        status,
        marriageDate: buildDateObj(marriageYear, marriageMonth, marriageDay, marriageApprox),
        divorceDate:
          status === 'divorced' || status === 'separated'
            ? buildDateObj(divorceYear, divorceMonth, divorceDay, false)
            : null,
        notes: notes.trim(),
      };
      await onUpdateUnion(union.id, payload);
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleUnlink = async () => {
    if (!onDeleteUnion) return;
    setIsSaving(true);
    try {
      await onDeleteUnion(union.id, keepParentId || partner1?.id);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh] text-slate-900 dark:text-slate-100 transition-colors">
        {/* Header with gradient */}
        <div
          className={`p-6 text-white relative shrink-0 ${
            isDivorced
              ? 'bg-gradient-to-r from-rose-900 via-slate-900 to-rose-900'
              : 'bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700'
          }`}
        >
          <div className="absolute top-4 right-4 flex items-center gap-1.5">
            {canEdit && !isEditing && !showUnlinkConfirm && (
              <button
                onClick={() => setIsEditing(true)}
                className="px-2.5 py-1 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-semibold flex items-center gap-1 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-3 pr-20">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner shrink-0">
              <Heart className="w-6 h-6 text-white fill-white/20" />
            </div>
            <div className="min-w-0">
              <span className="text-xs uppercase font-bold tracking-wider text-white/80">
                Family Union Record
              </span>
              <h3 className="text-lg font-extrabold text-white truncate">
                {partner1?.firstName} & {partner2?.firstName}
              </h3>
            </div>
          </div>
        </div>

        {/* Content body */}
        <div className="p-6 space-y-5 bg-white dark:bg-slate-900 overflow-y-auto flex-1">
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
                <p className="font-semibold text-xs text-slate-800 dark:text-slate-200 truncate">
                  {partner1?.firstName} {partner1?.lastName}
                </p>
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
                <p className="font-semibold text-xs text-slate-800 dark:text-slate-200 truncate">
                  {partner2?.firstName} {partner2?.lastName}
                </p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 capitalize">{partner2?.gender}</p>
              </div>
            </div>
          </div>

          {isEditing ? (
            <form id="edit-union-form" onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Union Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium outline-none focus:border-indigo-500"
                >
                  <option value="married">Married (Active)</option>
                  <option value="partner">Partner</option>
                  <option value="separated">Separated</option>
                  <option value="divorced">Divorced</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                  Marriage / Union Date
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    min="1800"
                    max="2035"
                    placeholder="Year (e.g. 2012)"
                    value={marriageYear}
                    onChange={(e) => setMarriageYear(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500"
                  />
                  <input
                    type="number"
                    min="1"
                    max="12"
                    placeholder="Month (1-12)"
                    value={marriageMonth}
                    onChange={(e) => setMarriageMonth(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500"
                  />
                  <input
                    type="number"
                    min="1"
                    max="31"
                    placeholder="Day (1-31)"
                    value={marriageDay}
                    onChange={(e) => setMarriageDay(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 cursor-pointer pt-0.5">
                  <input
                    type="checkbox"
                    checked={marriageApprox}
                    onChange={(e) => setMarriageApprox(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-0"
                  />
                  Approximate date (Circa)
                </label>
              </div>

              {(status === 'divorced' || status === 'separated') && (
                <div className="space-y-1.5 p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/50">
                  <label className="font-semibold text-rose-700 dark:text-rose-300 block">
                    {status === 'divorced' ? 'Divorce Date' : 'Separation Date'}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      min="1800"
                      max="2035"
                      placeholder="Year"
                      value={divorceYear}
                      onChange={(e) => setDivorceYear(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 outline-none focus:border-rose-500"
                    />
                    <input
                      type="number"
                      min="1"
                      max="12"
                      placeholder="Month"
                      value={divorceMonth}
                      onChange={(e) => setDivorceMonth(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 outline-none focus:border-rose-500"
                    />
                    <input
                      type="number"
                      min="1"
                      max="31"
                      placeholder="Day"
                      value={divorceDay}
                      onChange={(e) => setDivorceDay(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 outline-none focus:border-rose-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Notes & History
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ceremony location, anniversary story, or family notes..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 resize-none"
                />
              </div>
            </form>
          ) : (
            <>
              {/* Dates & Status Grid */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <span className="text-slate-400 dark:text-slate-500 block mb-1">Union Status</span>
                  <span
                    className={`font-semibold capitalize px-2 py-0.5 rounded text-[11px] inline-block ${
                      isDivorced
                        ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                        : 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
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
                    <span className="text-rose-500 dark:text-rose-400 block mb-1 font-medium">
                      Divorce / Dissolution Date
                    </span>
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
                      <div
                        key={child.id}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs"
                      >
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {child.firstName} {child.lastName}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded capitalize ${
                            child.relationType === 'adoptive'
                              ? 'bg-purple-100 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {child.relationType} child
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 dark:text-slate-500 italic">
                    No registered children from this union.
                  </p>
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

              {/* Unlink / Split Couple Section */}
              {canEdit && showUnlinkConfirm && (
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs space-y-3 animate-in fade-in">
                  <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300 font-bold">
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    <span>Unlink & split couple into separate cards?</span>
                  </div>
                  <p className="text-[11px] text-rose-700 dark:text-rose-300/80 leading-relaxed">
                    This removes the union record between {partner1?.firstName} and {partner2?.firstName}. Both member profiles stay in your tree as separate cards.
                  </p>
                  {children.length > 0 && (
                    <div>
                      <label className="font-semibold text-rose-800 dark:text-rose-300 block mb-1">
                        Keep {children.length} child link(s) attached to:
                      </label>
                      <select
                        value={keepParentId}
                        onChange={(e) => setKeepParentId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-medium"
                      >
                        {partner1 && (
                          <option value={partner1.id}>
                            {partner1.firstName} {partner1.lastName}
                          </option>
                        )}
                        {partner2 && (
                          <option value={partner2.id}>
                            {partner2.firstName} {partner2.lastName}
                          </option>
                        )}
                      </select>
                    </div>
                  )}
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowUnlinkConfirm(false)}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-800 text-slate-700 dark:text-slate-300 font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={handleUnlink}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold disabled:opacity-60"
                    >
                      {isSaving ? 'Splitting...' : 'Confirm Unlink'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex items-center justify-between shrink-0">
          {isEditing ? (
            <>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="edit-union-form"
                disabled={isSaving}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 shadow-sm transition-colors disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Saving...' : 'Save Union'}</span>
              </button>
            </>
          ) : (
            <>
              {canEdit && !showUnlinkConfirm ? (
                <button
                  type="button"
                  onClick={() => setShowUnlinkConfirm(true)}
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-1.5 transition-colors"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  <span>Unlink Couple</span>
                </button>
              ) : (
                <div />
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-slate-800 text-white hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
              >
                Close Details
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
