import React, { useState, useEffect, useMemo } from 'react';
import { X, UserPlus, Heart, Users, Link2, Search, Check, AlertTriangle } from 'lucide-react';
import { formatChildOrder, formatLifespan } from '../../utils/utils.js';

export default function QuickAddModal({
  isOpen,
  onClose,
  targetMember,
  mode, // 'root' | 'parent' | 'partner' | 'child'
  allMembers = [],
  onAddMember,
}) {
  const [tab, setTab] = useState('create'); // 'create' | 'link'
  const [existingSearch, setExistingSearch] = useState('');
  const [selectedExistingId, setSelectedExistingId] = useState('');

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
      setTab('create');
      setExistingSearch('');
      setSelectedExistingId('');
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

  const eligibleExistingMembers = useMemo(() => {
    if (!isOpen || mode === 'root') return [];
    const q = existingSearch.toLowerCase().trim();
    return allMembers
      .filter(m => !m.isDeleted && m.id !== targetMember?.id)
      .filter(m => {
        if (!q) return true;
        return `${m.firstName} ${m.lastName}`.toLowerCase().includes(q);
      });
  }, [isOpen, mode, allMembers, targetMember, existingSearch]);

  // Smart duplicate warning when creating a new member
  const potentialDuplicates = useMemo(() => {
    if (!isOpen || mode === 'root' || tab !== 'create') return [];
    const fn = firstName.trim().toLowerCase();
    const ln = lastName.trim().toLowerCase();
    const by = birthYear ? parseInt(birthYear, 10) : null;
    if (fn.length < 2) return [];

    return allMembers
      .filter(m => !m.isDeleted && m.id !== targetMember?.id)
      .filter(m => {
        const mFn = (m.firstName || '').toLowerCase();
        const mLn = (m.lastName || '').toLowerCase();
        const nameMatch = mFn === fn || (fn.length >= 3 && (mFn.includes(fn) || fn.includes(mFn)));
        if (!nameMatch) return false;
        if (ln && mLn && mLn !== ln && by && m.dateOfBirth?.year && Math.abs(m.dateOfBirth.year - by) > 3) {
          return false;
        }
        return true;
      })
      .slice(0, 3);
  }, [isOpen, mode, tab, firstName, lastName, birthYear, allMembers, targetMember]);

  if (!isOpen) return null;
  if (!targetMember && mode !== 'root') return null;

  const handleSubmit = (e) => {
    e.preventDefault();

    if (tab === 'link' && mode !== 'root') {
      if (!selectedExistingId) return;
      onAddMember({
        targetMemberId: targetMember?.id || null,
        mode,
        existingMemberId: selectedExistingId,
        childRelationType: relationType,
        partnerUnionStatus: unionStatus,
      });
      onClose();
      return;
    }

    if (!firstName.trim()) return;

    const newMemberData = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      gender,
      isAlive,
      dateOfBirth: birthYear
        ? { year: parseInt(birthYear, 10), month: null, day: null, isApproximated }
        : null,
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
            {mode === 'root'
              ? 'Create your first profile to anchor your family tree.'
              : 'Create a new profile or link an existing member to avoid duplicates.'}
          </p>

          {/* Create New vs Link Existing Tab Switcher */}
          {mode !== 'root' && allMembers.filter(m => !m.isDeleted && m.id !== targetMember?.id).length > 0 && (
            <div className="grid grid-cols-2 gap-1.5 mt-4 p-1 rounded-xl bg-white/10">
              <button
                type="button"
                onClick={() => setTab('create')}
                className={`py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  tab === 'create' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-300 hover:text-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create New</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('link')}
                className={`py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  tab === 'link' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Link Existing</span>
              </button>
            </div>
          )}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900">
          {tab === 'link' && mode !== 'root' ? (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={existingSearch}
                  onChange={(e) => setExistingSearch(e.target.value)}
                  placeholder="Search existing family members..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800"
                />
              </div>

              <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                {eligibleExistingMembers.length > 0 ? (
                  eligibleExistingMembers.map(m => {
                    const isPicked = selectedExistingId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedExistingId(m.id)}
                        className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-all ${
                          isPicked
                            ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 ring-1 ring-indigo-500/30'
                            : 'bg-slate-50/60 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-center shrink-0">
                            {m.firstName?.[0]}
                            {m.lastName?.[0]}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {m.firstName} {m.lastName}
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                              Gen {m.generation || 1} • {formatLifespan(m.dateOfBirth, m.dateOfDeath, m.isAlive)}
                            </p>
                          </div>
                        </div>
                        {isPicked && <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />}
                      </button>
                    );
                  })
                ) : (
                  <p className="text-center py-6 text-slate-400 italic">No matching existing members found.</p>
                )}
              </div>
            </div>
          ) : (
            <>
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

              {/* Smart Duplicate Detection Banner */}
              {potentialDuplicates.length > 0 && (
                <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 space-y-2 animate-in fade-in">
                  <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-300 font-bold text-[11px]">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>Similar member already in tree — avoid duplicates:</span>
                  </div>
                  <div className="space-y-1">
                    {potentialDuplicates.map(dup => (
                      <button
                        key={dup.id}
                        type="button"
                        onClick={() => {
                          setExistingSearch(dup.firstName || '');
                          setSelectedExistingId(dup.id);
                          setTab('link');
                        }}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-800 hover:border-indigo-400 flex items-center justify-between text-left transition-colors cursor-pointer"
                      >
                        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {dup.firstName} {dup.lastName}{' '}
                          <span className="text-[10px] text-slate-400 font-normal">
                            ({formatLifespan(dup.dateOfBirth, dup.dateOfDeath, dup.isAlive)})
                          </span>
                        </span>
                        <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 shrink-0 ml-2">
                          Link Instead →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 bg-slate-50/60 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Living Status</label>
                  <select
                    value={isAlive ? 'true' : 'false'}
                    onChange={(e) => setIsAlive(e.target.value === 'true')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 bg-slate-50/60 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium"
                  >
                    <option value="true">Living</option>
                    <option value="false">Deceased</option>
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
            </>
          )}

          {mode === 'partner' && (
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Union Status</label>
              <select
                value={unionStatus}
                onChange={(e) => setUnionStatus(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 bg-slate-50/60 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium"
              >
                <option value="married">Married (Active)</option>
                <option value="divorced">Divorced / Separated</option>
                <option value="partner">Partner</option>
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
                <option value="biological">Biological Child (Solid Edge)</option>
                <option value="adoptive">Adoptive Child (Dashed Edge)</option>
                <option value="guardian">Guardian / Foster (Dotted Edge)</option>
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
              disabled={tab === 'link' && mode !== 'root' && !selectedExistingId}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {tab === 'link' && mode !== 'root' ? 'Link Member' : 'Add Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
