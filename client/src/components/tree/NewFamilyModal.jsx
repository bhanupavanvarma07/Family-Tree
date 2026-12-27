import React, { useState } from 'react';
import { X, FolderPlus, User, Calendar, Sparkles } from 'lucide-react';

export default function NewFamilyModal({
  isOpen,
  onClose,
  onCreateFamily,
}) {
  const [familyName, setFamilyName] = useState('');
  const [familyCode, setFamilyCode] = useState('');
  const [description, setDescription] = useState('');
  const [startMode, setStartMode] = useState('withRoot'); // 'withRoot' | 'blank'
  const [rootFirstName, setRootFirstName] = useState('');
  const [rootLastName, setRootLastName] = useState('');
  const [rootGender, setRootGender] = useState('male');
  const [rootBirthYear, setRootBirthYear] = useState('');
  const [rootIsAlive, setRootIsAlive] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!familyName.trim()) {
      setFormError('Please enter a family tree name.');
      return;
    }
    if (startMode === 'withRoot' && !rootFirstName.trim()) {
      setFormError('Please enter a first name for the founding ancestor.');
      return;
    }

    setIsSubmitting(true);
    try {
      const rootMember = startMode === 'withRoot' ? {
        firstName: rootFirstName.trim(),
        lastName: rootLastName.trim() || familyName.trim().split(' ')[0],
        gender: rootGender,
        isAlive: rootIsAlive,
        dateOfBirth: rootBirthYear ? { year: parseInt(rootBirthYear, 10), month: null, day: null, isApproximated: false } : null,
        occupation: 'Family Founder',
        generation: 1,
      } : null;

      await onCreateFamily({
        familyName: familyName.trim(),
        familyCode: familyCode.trim() ? familyCode.trim().toUpperCase() : undefined,
        description: description.trim(),
        rootMember,
      });

      // Reset
      setFamilyName('');
      setFamilyCode('');
      setDescription('');
      setRootFirstName('');
      setRootLastName('');
      setRootBirthYear('');
      onClose();
    } catch (err) {
      console.error("Error creating new family tree:", err);
      setFormError(err.message || "Failed to create family tree. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh] text-slate-900 dark:text-slate-100 transition-colors">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white relative shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
              <FolderPlus className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">Custom Family Tree</span>
              <h3 className="text-base font-bold text-white">Create New Family Tree</h3>
            </div>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Start a fresh, custom family tree in your database and add your ancestors branch by branch.
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1 text-xs text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium">
              {formError}
            </div>
          )}
          {/* Tree Info */}
          <div className="space-y-3">
            <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs">1. Tree Information</h4>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Family Tree Name *</label>
              <input
                type="text"
                required
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                placeholder="e.g. Sharma Family Heritage"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                {showAdvanced ? '− Hide optional ID & description' : '+ Customize Family ID & description (optional)'}
              </button>
            </div>

            {showAdvanced && (
              <div className="space-y-3 pt-1 animate-in fade-in">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">Custom Family ID / Code (Optional)</label>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">Unique identifier</span>
                  </div>
                  <input
                    type="text"
                    value={familyCode}
                    onChange={(e) => setFamilyCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                    placeholder={familyName ? `e.g. ${familyName.replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'FAM'}-2026 (or leave blank to auto-generate)` : 'e.g. VARMA-2026 (or leave blank to auto-generate)'}
                    maxLength={20}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-mono text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500 uppercase text-xs tracking-wider"
                  />
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                    Family members will use this code to join your tree. Leave blank to auto-generate a unique code.
                  </p>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Description (Optional)</label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Our ancestors from Punjab to the United States"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Starting Structure Option */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs">2. Starting Tree Structure</h4>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStartMode('withRoot')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  startMode === 'withRoot'
                    ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-200 font-semibold ring-2 ring-indigo-500/20'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-600 dark:text-slate-400'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <User className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="font-bold text-xs">With First Person</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                  Start with a founding root member (you or an ancestor).
                </p>
              </button>

              <button
                type="button"
                onClick={() => setStartMode('blank')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  startMode === 'blank'
                    ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-200 font-semibold ring-2 ring-indigo-500/20'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-600 dark:text-slate-400'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <FolderPlus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="font-bold text-xs">Blank Tree</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                  Empty canvas. Add anyone freely from scratch.
                </p>
              </button>
            </div>
          </div>

          {/* Root Member Info (Shown only if startMode === 'withRoot') */}
          {startMode === 'withRoot' && (
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800 animate-in fade-in">
              <div>
                <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs">3. First Person Details</h4>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  Every family tree begins with one person. You can add parents, partners, and children around them immediately.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">First Name *</label>
                  <input
                    type="text"
                    required={startMode === 'withRoot'}
                    value={rootFirstName}
                    onChange={(e) => setRootFirstName(e.target.value)}
                    placeholder="e.g. Anand"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Last Name</label>
                  <input
                    type="text"
                    value={rootLastName}
                    onChange={(e) => setRootLastName(e.target.value)}
                    placeholder="e.g. Sharma"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Gender</label>
                  <select
                    value={rootGender}
                    onChange={(e) => setRootGender(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium outline-none focus:border-indigo-500"
                  >
                    <option value="male" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Male</option>
                    <option value="female" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Female</option>
                    <option value="other" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Other</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Birth Year</label>
                  <input
                    type="number"
                    placeholder="e.g. 1960"
                    value={rootBirthYear}
                    onChange={(e) => setRootBirthYear(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Status</label>
                  <select
                    value={rootIsAlive ? "true" : "false"}
                    onChange={(e) => setRootIsAlive(e.target.value === "true")}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium outline-none focus:border-indigo-500"
                  >
                    <option value="true" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Living</option>
                    <option value="false" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Deceased</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Footer Submit */}
          <div className="pt-4 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-md transition-colors flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Saving to Database...' : 'Create Tree in MongoDB'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
