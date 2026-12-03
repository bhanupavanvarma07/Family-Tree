import React, { useState, useEffect } from 'react';
import { X, UserPlus, Heart, Users, Calendar, AlertCircle } from 'lucide-react';
import { formatChildOrder } from '../../utils/utils.js';

export default function QuickAddModal({
  isOpen,
  onClose,
  targetMember,
  mode, // 'parent' | 'partner' | 'child'
  onAddMember,
}) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState(targetMember?.lastName || '');
  const [gender, setGender] = useState('female');
  const [isAlive, setIsAlive] = useState(true);
  const [birthYear, setBirthYear] = useState('');
  const [birthOrder, setBirthOrder] = useState('');
  const [isApproximated, setIsApproximated] = useState(false);
  const [relationType, setRelationType] = useState('biological'); // for child
  const [unionStatus, setUnionStatus] = useState('married'); // for partner

  useEffect(() => {
    if (isOpen) {
      setFirstName('');
      setLastName(mode === 'partner' ? '' : targetMember?.lastName || '');
      if (mode === 'partner' && targetMember?.gender) {
        setGender(targetMember.gender === 'male' ? 'female' : 'male');
      } else {
        setGender('male');
      }
      setIsAlive(true);
      setBirthYear('');
      setBirthOrder('');
      setIsApproximated(false);
      setRelationType('biological');
      setUnionStatus('married');
    }
  }, [isOpen, mode, targetMember]);

  if (!isOpen) return null;
  if (!targetMember && mode !== 'root') return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!firstName.trim()) return;

    const newMemberData = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      gender,
      isAlive,
      dateOfBirth: birthYear ? { year: parseInt(birthYear, 10), month: null, day: null, isApproximated } : null,
      birthOrder: birthOrder ? parseInt(birthOrder, 10) : null,
      dateOfDeath: null,
      occupation: '',
      location: targetMember?.location || '',
      bio: '',
      profileImage: '',
    };

    onAddMember({
      targetMemberId: targetMember?.id || null,
      mode,
      newMemberData,
      childRelationType: relationType,
      partnerUnionStatus: unionStatus,
    });

    onClose();
  };

  const getTitle = () => {
    if (mode === 'root') return 'Add First Family Member';
    if (mode === 'parent') return `Add Parent for ${targetMember?.firstName}`;
    if (mode === 'partner') return `Add Partner / Spouse for ${targetMember?.firstName}`;
    return `Add Child for ${targetMember?.firstName}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden text-slate-900 dark:text-slate-100 transition-colors">
        {/* Header */}
        <div className="p-6 bg-slate-900 dark:bg-slate-950 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            {mode === 'parent' && <UserPlus className="w-5 h-5 text-indigo-400" />}
            {mode === 'partner' && <Heart className="w-5 h-5 text-rose-400" />}
            {mode === 'child' && <Users className="w-5 h-5 text-emerald-400" />}
            <h3 className="text-base font-bold text-white">{getTitle()}</h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Quick add generates the new profile and updates your family tree immediately.
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">First Name *</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="e.g. Ramesh"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Last Name</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="e.g. Varma"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 bg-slate-50/60 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium"
              >
                <option value="male" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Male</option>
                <option value="female" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Female</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Living Status</label>
              <select
                value={isAlive ? "true" : "false"}
                onChange={(e) => setIsAlive(e.target.value === "true")}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 bg-slate-50/60 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium"
              >
                <option value="true" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Living</option>
                <option value="false" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Deceased</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Birth Year</label>
              <input
                type="number"
                min="1800"
                max="2030"
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                placeholder="e.g. 1955"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
              <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400 shrink-0 cursor-pointer select-none mt-1.5 text-[11px]">
                <input
                  type="checkbox"
                  checked={isApproximated}
                  onChange={(e) => setIsApproximated(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-0"
                />
                Approx. (Circa)
              </label>
            </div>

            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Child Number <span className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">(Optional)</span>
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={birthOrder}
                onChange={(e) => setBirthOrder(e.target.value)}
                placeholder="e.g. 1 (1st), 2 (2nd)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
              <p className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold mt-1">
                {birthOrder ? `★ ${formatChildOrder(birthOrder, gender)}` : 'e.g. 1 for 1st son, 2 for 2nd'}
              </p>
            </div>
          </div>

          {mode === 'partner' && (
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Union Status</label>
              <select
                value={unionStatus}
                onChange={(e) => setUnionStatus(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 bg-slate-50/60 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium"
              >
                <option value="married" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Married (Active)</option>
                <option value="divorced" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Divorced / Separated</option>
                <option value="partner" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Partner</option>
              </select>
            </div>
          )}

          {mode === 'child' && (
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Relationship Type</label>
              <select
                value={relationType}
                onChange={(e) => setRelationType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 bg-slate-50/60 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium"
              >
                <option value="biological" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Biological Child (Solid Edge)</option>
                <option value="adoptive" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Adoptive Child (Dashed Edge)</option>
                <option value="guardian" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Guardian / Foster (Dotted Edge)</option>
              </select>
            </div>
          )}

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-md transition-colors"
            >
              Add Member
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
