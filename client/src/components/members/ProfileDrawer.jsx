import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  Calendar,
  MapPin,
  Briefcase,
  Heart,
  Users,
  UserPlus,
  Focus,
  Trash2,
  Edit3,
  CheckCircle2,
  ShieldCheck,
  Lock,
  AlertTriangle,
  Sparkles,
  Home,
  Image as ImageIcon,
  Clock,
  Send,
  Check,
  MessageCircle,
  ChevronRight,
  GitCompare,
  ZoomIn,
} from 'lucide-react';
import { formatGenDate, formatLifespan, formatChildOrder } from '../../utils/utils.js';
import { SlidingTabs } from '../ui/MicroInteractions.jsx';
import {
  BlurText,
  SpotlightCard,
  StarBorder,
  Magnet,
  ClickSpark,
  AnimatedListRow,
} from '../ui/ChatWowComponents.jsx';

export default function ProfileDrawer({
  member,
  unions,
  relationships,
  allMembers,
  currentUserId,
  privacyMode,
  isOpen,
  onClose,
  onSelectMember,
  onFocusMember,
  onClaimProfile,
  onQuickAdd,
  onEditProfile,
  onSoftDeleteMember,
  onFindRelationship,
  onSuggestEdit,
  onMessageMember,
  canEdit = true,
}) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'family' | 'memories'
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [showSuggestForm, setShowSuggestForm] = useState(false);
  const [suggestSubmitting, setSuggestSubmitting] = useState(false);
  const [suggestFeedback, setSuggestFeedback] = useState('');
  const [suggestError, setSuggestError] = useState('');
  const [suggestForm, setSuggestForm] = useState({
    occupation: '',
    location: '',
    gotra: '',
    intiperu: '',
    nativeVillage: '',
    teluguName: '',
    bio: '',
    note: '',
  });

  useEffect(() => {
    setActiveTab('overview');
    setShowDeleteConfirm(false);
    setLightboxPhoto(null);
    setShowSuggestForm(false);
    setSuggestFeedback('');
    setSuggestError('');
    if (member) {
      setSuggestForm({
        occupation: member.occupation || '',
        location: member.location || '',
        gotra: member.gotra || '',
        intiperu: member.intiperu || '',
        nativeVillage: member.nativeVillage || '',
        teluguName: member.teluguName || '',
        bio: member.bio || '',
        note: '',
      });
    }
  }, [member?.id, isOpen]);

  if (!isOpen || !member) return null;

  const handleOpenSuggestForm = () => {
    setSuggestForm({
      occupation: member.occupation || '',
      location: member.location || '',
      gotra: member.gotra || '',
      intiperu: member.intiperu || '',
      nativeVillage: member.nativeVillage || '',
      teluguName: member.teluguName || '',
      bio: member.bio || '',
      note: '',
    });
    setSuggestError('');
    setSuggestFeedback('');
    setActiveTab('overview');
    setShowSuggestForm(true);
  };

  const handleSubmitSuggestion = async (e) => {
    e.preventDefault();
    if (!onSuggestEdit) return;
    const fields = ['occupation', 'location', 'gotra', 'intiperu', 'nativeVillage', 'teluguName', 'bio'];
    const proposedChanges = {};
    fields.forEach((f) => {
      const nextVal = (suggestForm[f] || '').trim();
      const prevVal = (member[f] || '').trim();
      if (nextVal !== prevVal) {
        proposedChanges[f] = nextVal;
      }
    });

    if (Object.keys(proposedChanges).length === 0) {
      setSuggestError('Please change at least one field before sending a suggestion.');
      return;
    }

    setSuggestSubmitting(true);
    setSuggestError('');
    try {
      await onSuggestEdit({
        memberId: member.id,
        proposedChanges,
        note: suggestForm.note.trim(),
      });
      setSuggestFeedback('Sent to family editors for approval!');
      setShowSuggestForm(false);
    } catch (err) {
      setSuggestError(err?.response?.data?.message || err?.message || 'Failed to submit edit suggestion.');
    } finally {
      setSuggestSubmitting(false);
    }
  };

  const isDeceased = !member.isAlive;
  const isClaimedByMe = Boolean(
    currentUserId && member.userId && member.userId.toString() === currentUserId.toString()
  );
  const isClaimed = Boolean(member.userId);
  const isPrivacyActive = privacyMode === 'viewer' && member.isAlive && !isClaimedByMe;

  // Find parents
  const parentLinks = relationships.filter((r) => r.childId === member.id);
  const parents = [];
  parentLinks.forEach((rel) => {
    if (rel.singleParentId) {
      const p = allMembers.find((m) => m.id === rel.singleParentId && !m.isDeleted);
      if (p) parents.push({ ...p, relationType: rel.relationshipType });
    }
    if (rel.unionId) {
      const u = unions.find((x) => x.id === rel.unionId);
      if (u) {
        const p1 = allMembers.find((m) => m.id === u.partner1Id && !m.isDeleted);
        const p2 = allMembers.find((m) => m.id === u.partner2Id && !m.isDeleted);
        if (p1 && !parents.some((x) => x.id === p1.id)) {
          parents.push({ ...p1, relationType: rel.relationshipType });
        }
        if (p2 && !parents.some((x) => x.id === p2.id)) {
          parents.push({ ...p2, relationType: rel.relationshipType });
        }
      }
    }
  });

  // Find partners
  const memberUnions = unions.filter((u) => u.partner1Id === member.id || u.partner2Id === member.id);
  const partners = memberUnions
    .map((u) => {
      const partnerId = u.partner1Id === member.id ? u.partner2Id : u.partner1Id;
      const partner = allMembers.find((m) => m.id === partnerId && !m.isDeleted);
      return { partner, union: u };
    })
    .filter((p) => Boolean(p.partner));

  // Find children
  const children = [];
  memberUnions.forEach((u) => {
    const childRels = relationships.filter((r) => r.unionId === u.id);
    childRels.forEach((rel) => {
      const child = allMembers.find((m) => m.id === rel.childId && !m.isDeleted);
      if (child && !children.some((c) => c.id === child.id)) {
        children.push({ ...child, relationType: rel.relationshipType, withUnion: u });
      }
    });
  });
  relationships
    .filter((r) => r.singleParentId === member.id)
    .forEach((rel) => {
      const child = allMembers.find((m) => m.id === rel.childId && !m.isDeleted);
      if (child && !children.some((c) => c.id === child.id)) {
        children.push({ ...child, relationType: rel.relationshipType });
      }
    });

  const handleDelete = () => {
    onSoftDeleteMember(member.id);
    setShowDeleteConfirm(false);
    onClose();
  };

  const totalRelations = parents.length + partners.length + children.length;
  const galleryItems = !isPrivacyActive && Array.isArray(member.gallery) ? member.gallery : [];
  const lifeEvents = !isPrivacyActive && Array.isArray(member.lifeEvents) ? member.lifeEvents : [];
  const totalMemories = galleryItems.length + lifeEvents.length;

  const renderRelativeRow = (person, badgeText, badgeCls, idx) => (
    <AnimatedListRow key={`${person.id}-${idx}`} index={idx}>
      <SpotlightCard
        spotlightColor="rgba(99, 102, 241, 0.14)"
        className="rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 hover:border-indigo-300 dark:hover:border-indigo-600/60 transition-colors"
      >
        <button
          type="button"
          onClick={() => (onSelectMember ? onSelectMember(person) : onFocusMember?.(person.id))}
          className="w-full p-2.5 flex items-center justify-between gap-2.5 text-left cursor-pointer active:scale-[0.99] transition-transform"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {person.profileImage ? (
              <img
                src={person.profileImage}
                alt={person.firstName}
                className="w-9 h-9 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500/20 to-emerald-500/20 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-center shrink-0 border border-indigo-200/60 dark:border-indigo-800/50">
                {person.firstName?.[0]}
                {person.lastName?.[0]}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-bold text-xs text-slate-900 dark:text-slate-100 truncate">
                {person.firstName} {person.lastName}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Gen {person.generation || 1} • {person.isAlive ? 'Living' : 'Deceased'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${badgeCls}`}>
              {badgeText}
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </button>
      </SpotlightCard>
    </AnimatedListRow>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${member.firstName} ${member.lastName} Profile`}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-[2px] flex justify-end"
    >
      <motion.aside
        key={member.id}
        initial={{ x: 48, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200/80 dark:border-slate-800 shadow-2xl flex flex-col text-slate-900 dark:text-slate-100 overflow-hidden"
      >
        {/* Top Hero Header */}
        <div className="relative p-5 pb-4 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white shrink-0 overflow-hidden">
          {/* Subtle ambient glow behind avatar */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -left-10 w-44 h-44 rounded-full bg-emerald-500/20 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 right-0 w-44 h-44 rounded-full bg-indigo-500/25 blur-2xl"
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile drawer"
            className="absolute top-3.5 right-3.5 z-20 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/85 hover:text-white transition-all active:scale-90 cursor-pointer backdrop-blur-md"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Identity Row — fixed square avatar size (w-20 h-20 shrink-0) so long photos never squish text */}
          <div className="relative z-10 flex items-center gap-3.5 pr-8">
            <div className="relative shrink-0">
              {member.profileImage ? (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxPhoto({
                      url: member.profileImage,
                      caption: `${member.firstName} ${member.lastName}`,
                    })
                  }
                  title="Tap to view full photo"
                  className="group relative w-20 h-20 rounded-2xl overflow-hidden border-2 border-white/25 shadow-lg block cursor-pointer"
                >
                  <img
                    src={member.profileImage}
                    alt={`${member.firstName} ${member.lastName}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  <span className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <ZoomIn className="w-4 h-4 text-white" />
                  </span>
                </button>
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500/40 to-emerald-500/35 border-2 border-white/25 shadow-lg flex items-center justify-center font-extrabold text-2xl text-white backdrop-blur-md">
                  {member.firstName?.[0]}
                  {member.lastName?.[0]}
                </div>
              )}
              {isClaimed && (
                <div
                  title="Verified Account Profile"
                  className="absolute -bottom-1 -right-1 bg-emerald-500 text-white rounded-full p-1 border-2 border-slate-900 shadow-sm"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold leading-tight text-white">
                <BlurText text={`${member.firstName} ${member.lastName || ''}`.trim()} delayStep={0.04} />
              </h2>
              {!isPrivacyActive && member.teluguName && (
                <p className="text-xs font-medium text-amber-200/95 mt-0.5 truncate">
                  {member.teluguName}
                </p>
              )}

              <p className="text-xs text-indigo-200/85 font-medium mt-1 truncate">
                {isPrivacyActive
                  ? 'Living Individual'
                  : formatLifespan(member.dateOfBirth, member.dateOfDeath, member.isAlive)}
              </p>

              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/15 border border-white/15 text-white backdrop-blur-sm">
                  Gen {member.generation || 1}
                </span>
                {member.birthOrder && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-200 border border-amber-400/30">
                    {formatChildOrder(member.birthOrder, member.gender)}
                  </span>
                )}
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                    isDeceased
                      ? 'bg-slate-800/80 border-slate-600/60 text-slate-300'
                      : 'bg-emerald-500/20 border-emerald-400/30 text-emerald-200'
                  }`}
                >
                  {isDeceased ? 'Deceased' : 'Living'}
                </span>
                {isClaimedByMe && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/30 border border-indigo-400/35 text-indigo-100 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-indigo-200" /> You
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Header Edit / Suggest Button + Glassic Gradient Tabs */}
          <div className="relative z-10 mt-4 flex items-center justify-between gap-2">
            <div className="flex-1 min-w-0">
              <SlidingTabs
                layoutId="profile-drawer-tabs"
                variant="glassicDark"
                fullWidth
                size="sm"
                activeTab={activeTab}
                onChange={setActiveTab}
                tabs={[
                  {
                    id: 'overview',
                    label: 'Overview',
                    icon: <Sparkles className="w-3 h-3" />,
                  },
                  {
                    id: 'family',
                    label: `Family (${totalRelations})`,
                    icon: <Users className="w-3 h-3" />,
                  },
                  {
                    id: 'memories',
                    label: totalMemories > 0 ? `Memories (${totalMemories})` : 'Memories',
                    icon: <ImageIcon className="w-3 h-3" />,
                  },
                ]}
              />
            </div>

            {canEdit && (
              <Magnet strength={0.18}>
                <button
                  type="button"
                  onClick={() => onEditProfile(member)}
                  title="Edit profile, photo, and timeline"
                  className="px-2.5 py-1.5 rounded-xl glassic-tab-track-dark text-white text-[11px] font-bold flex items-center gap-1 hover:bg-white/25 transition-all active:scale-95 cursor-pointer shrink-0"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              </Magnet>
            )}
          </div>
        </div>

        {/* Main Scroll Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-white dark:bg-slate-900">
          {/* Privacy Warning Banner */}
          {isPrivacyActive && (
            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-300">
              <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                Living Member Privacy is active. Sensitive personal records are protected from viewers.
              </span>
            </div>
          )}

          {/* Tab Content with Smooth Transitions */}
          <AnimatePresence mode="wait">
            {activeTab === 'overview' && (
              <motion.div
                key="tab-overview"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="space-y-4"
              >
                {/* Claim Profile Banner */}
                {!isClaimed && (
                  <StarBorder
                    glowColor="from-indigo-400 via-emerald-400 to-indigo-400"
                    className="rounded-2xl"
                    innerClassName="p-3.5 rounded-2xl bg-indigo-50/95 dark:bg-indigo-950/60 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-bold text-indigo-950 dark:text-indigo-100">
                        Is this you?
                      </p>
                      <p className="text-[11px] text-indigo-700/80 dark:text-indigo-300/85">
                        Claim this profile to manage your personal record.
                      </p>
                    </div>
                    <ClickSpark sparkColor="#6366f1">
                      <button
                        type="button"
                        onClick={() => onClaimProfile(member.id)}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white transition-all active:scale-95 shrink-0 shadow-md shadow-indigo-500/20 cursor-pointer"
                      >
                        Claim Profile
                      </button>
                    </ClickSpark>
                  </StarBorder>
                )}

                {/* Suggest-an-Edit Feedback */}
                {suggestFeedback && (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2 font-semibold">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{suggestFeedback}</span>
                  </div>
                )}

                {/* Inline Viewer Suggest-an-Edit Form */}
                {showSuggestForm && !canEdit && onSuggestEdit && (
                  <form
                    onSubmit={handleSubmitSuggestion}
                    className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 space-y-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                        <Send className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        Propose Profile Update
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowSuggestForm(false)}
                        className="text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
                      Editors or owners will review your changes before updating the tree.
                    </p>
                    {suggestError && (
                      <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px]">
                        {suggestError}
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Occupation"
                        value={suggestForm.occupation}
                        onChange={(e) => setSuggestForm((prev) => ({ ...prev, occupation: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                      <input
                        type="text"
                        placeholder="City / Location"
                        value={suggestForm.location}
                        onChange={(e) => setSuggestForm((prev) => ({ ...prev, location: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                      <input
                        type="text"
                        placeholder="Intiperu / Surname"
                        value={suggestForm.intiperu}
                        onChange={(e) => setSuggestForm((prev) => ({ ...prev, intiperu: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                      <input
                        type="text"
                        placeholder="Gotra"
                        value={suggestForm.gotra}
                        onChange={(e) => setSuggestForm((prev) => ({ ...prev, gotra: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                      <input
                        type="text"
                        placeholder="Native Village"
                        value={suggestForm.nativeVillage}
                        onChange={(e) => setSuggestForm((prev) => ({ ...prev, nativeVillage: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                      <input
                        type="text"
                        placeholder="Native Script Name"
                        value={suggestForm.teluguName}
                        onChange={(e) => setSuggestForm((prev) => ({ ...prev, teluguName: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      />
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Biography update..."
                      value={suggestForm.bio}
                      onChange={(e) => setSuggestForm((prev) => ({ ...prev, bio: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    />
                    <input
                      type="text"
                      placeholder="Optional note for admin (e.g. Verified from wedding card)"
                      value={suggestForm.note}
                      onChange={(e) => setSuggestForm((prev) => ({ ...prev, note: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowSuggestForm(false)}
                        className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={suggestSubmitting}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-3 h-3" />
                        {suggestSubmitting ? 'Sending...' : 'Submit Suggestion'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Vital Information */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Vital Details
                    </h4>
                    {!canEdit && onSuggestEdit && !isPrivacyActive && (
                      <button
                        type="button"
                        onClick={handleOpenSuggestForm}
                        className="flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                      >
                        <Send className="w-3 h-3" /> Suggest Edit
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    {member.birthOrder && (
                      <SpotlightCard
                        spotlightColor="rgba(99, 102, 241, 0.14)"
                        className="p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/40 col-span-2"
                      >
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-indigo-500 dark:text-indigo-300/75 block mb-0.5">
                          Child Order
                        </span>
                        <span className="font-bold text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                          ★ {formatChildOrder(member.birthOrder, member.gender)} in Family
                        </span>
                      </SpotlightCard>
                    )}

                    <SpotlightCard
                      spotlightColor="rgba(16, 185, 129, 0.12)"
                      className="p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70"
                    >
                      <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 block mb-1">
                        Date of Birth
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span className="truncate">
                          {isPrivacyActive ? 'Restricted' : formatGenDate(member.dateOfBirth)}
                        </span>
                      </span>
                    </SpotlightCard>

                    <SpotlightCard
                      spotlightColor="rgba(16, 185, 129, 0.12)"
                      className="p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70"
                    >
                      <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 block mb-1">
                        {isDeceased ? 'Date of Passing' : 'Status'}
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span className="truncate">
                          {isDeceased ? formatGenDate(member.dateOfDeath) : 'Living'}
                        </span>
                      </span>
                    </SpotlightCard>

                    {member.location && (
                      <SpotlightCard
                        spotlightColor="rgba(99, 102, 241, 0.12)"
                        className="p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70"
                      >
                        <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 block mb-1">
                          Location
                        </span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span className="truncate">
                            {isPrivacyActive ? 'Private' : member.location}
                          </span>
                        </span>
                      </SpotlightCard>
                    )}

                    {member.occupation && (
                      <SpotlightCard
                        spotlightColor="rgba(99, 102, 241, 0.12)"
                        className="p-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70"
                      >
                        <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 block mb-1">
                          Occupation
                        </span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <Briefcase className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span className="truncate">{member.occupation}</span>
                        </span>
                      </SpotlightCard>
                    )}
                  </div>
                </div>

                {/* Cultural Heritage & Roots */}
                {!isPrivacyActive && (member.intiperu || member.gotra || member.nativeVillage) && (
                  <div className="space-y-2.5">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Ancestral Heritage
                    </h4>
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      {member.intiperu && (
                        <SpotlightCard
                          spotlightColor="rgba(245, 158, 11, 0.15)"
                          className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50"
                        >
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-700/80 dark:text-amber-300/70 block mb-0.5">
                            Intiperu / Surname
                          </span>
                          <span className="font-bold text-slate-800 dark:text-slate-100">
                            {member.intiperu}
                          </span>
                        </SpotlightCard>
                      )}
                      {member.gotra && (
                        <SpotlightCard
                          spotlightColor="rgba(245, 158, 11, 0.15)"
                          className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50"
                        >
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-700/80 dark:text-amber-300/70 block mb-0.5">
                            Gotra
                          </span>
                          <span className="font-bold text-slate-800 dark:text-slate-100">
                            {member.gotra}
                          </span>
                        </SpotlightCard>
                      )}
                      {member.nativeVillage && (
                        <SpotlightCard
                          spotlightColor="rgba(245, 158, 11, 0.15)"
                          className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 col-span-2"
                        >
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-700/80 dark:text-amber-300/70 block mb-0.5">
                            Native Village / Origin
                          </span>
                          <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                            <Home className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                            {member.nativeVillage}
                          </span>
                        </SpotlightCard>
                      )}
                    </div>
                  </div>
                )}

                {/* Biography */}
                {member.bio && !isPrivacyActive && (
                  <div className="space-y-2">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Biography &amp; Family Notes
                    </h4>
                    <div className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {member.bio}
                    </div>
                  </div>
                )}

                {/* Quick Glance Family Preview Link */}
                <button
                  type="button"
                  onClick={() => setActiveTab('family')}
                  className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/30 border border-slate-200/80 dark:border-slate-700/70 flex items-center justify-between text-xs font-semibold transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                    <Users className="w-4 h-4 text-indigo-500" />
                    <span>
                      View {parents.length} parent{parents.length === 1 ? '' : 's'}, {partners.length} spouse
                      {partners.length === 1 ? '' : 's'}, {children.length} child
                      {children.length === 1 ? '' : 'ren'}
                    </span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              </motion.div>
            )}

            {activeTab === 'family' && (
              <motion.div
                key="tab-family"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="space-y-4"
              >
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Tap any family member card below to jump straight to their profile.
                </p>

                {/* Parents */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Parents ({parents.length})
                    </span>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onQuickAdd(member, 'parent')}
                        className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        + Add Parent
                      </button>
                    )}
                  </div>
                  {parents.length > 0 ? (
                    <div className="space-y-2">
                      {parents.map((p, idx) =>
                        renderRelativeRow(
                          p,
                          p.relationType || 'parent',
                          'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300',
                          idx
                        )
                      )}
                    </div>
                  ) : (
                    <div className="p-3 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-xs text-slate-400 italic">
                      No parent records recorded yet.
                    </div>
                  )}
                </div>

                {/* Partners / Spouses */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Partners / Spouses ({partners.length})
                    </span>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onQuickAdd(member, 'partner')}
                        className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        + Add Partner
                      </button>
                    )}
                  </div>
                  {partners.length > 0 ? (
                    <div className="space-y-2">
                      {partners.map(({ partner, union }, idx) =>
                        renderRelativeRow(
                          partner,
                          union.status,
                          union.status === 'divorced'
                            ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400'
                            : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400',
                          idx
                        )
                      )}
                    </div>
                  ) : (
                    <div className="p-3 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-xs text-slate-400 italic">
                      No partner records recorded yet.
                    </div>
                  )}
                </div>

                {/* Children */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Children ({children.length})
                    </span>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onQuickAdd(member, 'child')}
                        className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        + Add Child
                      </button>
                    )}
                  </div>
                  {children.length > 0 ? (
                    <div className="space-y-2">
                      {children.map((child, idx) =>
                        renderRelativeRow(
                          child,
                          child.relationType || 'biological',
                          'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400',
                          idx
                        )
                      )}
                    </div>
                  ) : (
                    <div className="p-3 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-xs text-slate-400 italic">
                      No children recorded yet.
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === 'memories' && (
              <motion.div
                key="tab-memories"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="space-y-5"
              >
                {/* Photo Album */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-emerald-500" /> Memory Album ({galleryItems.length})
                    </h4>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onEditProfile(member)}
                        className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        + Add Photos
                      </button>
                    )}
                  </div>
                  {galleryItems.length > 0 ? (
                    <div className="grid grid-cols-3 gap-2">
                      {galleryItems.map((photo, idx) => (
                        <button
                          key={photo.id || idx}
                          type="button"
                          onClick={() => setLightboxPhoto(photo)}
                          className="group relative aspect-square rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer"
                        >
                          <img
                            src={photo.url}
                            alt={photo.caption || 'Family memory'}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                          {(photo.caption || photo.year) && (
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-1.5 text-left">
                              <p className="text-[10px] text-white font-medium truncate">
                                {photo.year ? `${photo.year} • ` : ''}
                                {photo.caption || ''}
                              </p>
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-400">
                      {isPrivacyActive
                        ? 'Photos hidden under Living Privacy mode.'
                        : 'No album photos yet. Add photos via Edit Profile.'}
                    </div>
                  )}
                </div>

                {/* Life Timeline */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-indigo-500" /> Life Timeline ({lifeEvents.length})
                    </h4>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onEditProfile(member)}
                        className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        + Add Milestone
                      </button>
                    )}
                  </div>
                  {lifeEvents.length > 0 ? (
                    <div className="relative pl-4 border-l-2 border-indigo-200 dark:border-indigo-900/70 space-y-3">
                      {[...lifeEvents]
                        .sort((a, b) => (Number(a.year) || 9999) - (Number(b.year) || 9999))
                        .map((ev, idx) => (
                          <AnimatedListRow key={ev.id || idx} index={idx}>
                            <div className="relative p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 text-xs">
                              <span className="absolute -left-[22px] top-3.5 w-2.5 h-2.5 rounded-full bg-indigo-500 ring-4 ring-white dark:ring-slate-900" />
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="font-bold text-slate-900 dark:text-slate-100">{ev.title}</span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {ev.category && (
                                    <span className="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 text-[10px] font-semibold capitalize">
                                      {ev.category}
                                    </span>
                                  )}
                                  {ev.year && (
                                    <span className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold">
                                      {ev.year}
                                    </span>
                                  )}
                                </div>
                              </div>
                              {ev.description && (
                                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                                  {ev.description}
                                </p>
                              )}
                            </div>
                          </AnimatedListRow>
                        ))}
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-400">
                      No life timeline milestones added yet.
                    </div>
                  )}
                </div>

                {/* Soft Delete / Archive Section safely placed inside Memories/Manage tab */}
                {canEdit && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    {showDeleteConfirm ? (
                      <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs space-y-3">
                        <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300 font-bold">
                          <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                          <span>Move {member.firstName} to Archive?</span>
                        </div>
                        <p className="text-[11px] text-rose-700 dark:text-rose-300/80">
                          Connected children and unions remain preserved and can be restored anytime from the Family Archive.
                        </p>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowDeleteConfirm(false)}
                            className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-800 font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleDelete}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-semibold hover:bg-rose-700 cursor-pointer"
                          >
                            Yes, Archive
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(true)}
                        className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 font-semibold p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Move to Archive (Soft Delete)
                      </button>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Glassic Gradient Quick Action Footer */}
        <div className="p-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-slate-200/80 dark:border-slate-800 glassic-floating-bar !border-x-0 !border-b-0 flex flex-col gap-2 shrink-0">
          {canEdit && (
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onQuickAdd(member, 'parent')}
                className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold bg-white/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 active:scale-95 transition-all shadow-sm cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" /> + Parent
              </button>
              <button
                type="button"
                onClick={() => onQuickAdd(member, 'partner')}
                className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold bg-white/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-rose-50 dark:hover:bg-rose-950/40 active:scale-95 transition-all shadow-sm cursor-pointer"
              >
                <Heart className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400" /> + Partner
              </button>
              <button
                type="button"
                onClick={() => onQuickAdd(member, 'child')}
                className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold bg-white/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 active:scale-95 transition-all shadow-sm cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> + Child
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <ClickSpark className="flex-1" sparkColor="#6366f1">
              <button
                type="button"
                onClick={() => onFocusMember(member.id)}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white active:scale-[0.98] transition-all shadow-md shadow-indigo-500/20 cursor-pointer"
              >
                <Focus className="w-3.5 h-3.5" /> Focus View
              </button>
            </ClickSpark>

            {onFindRelationship && (
              <button
                type="button"
                onClick={() => onFindRelationship(member)}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold bg-white/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 transition-all shadow-sm cursor-pointer"
              >
                <GitCompare className="w-3.5 h-3.5 text-violet-500" />
                <span>Relation</span>
              </button>
            )}

            {member.userId &&
              onMessageMember &&
              member.userId.toString() !== (currentUserId || '').toString() && (
                <Magnet strength={0.18}>
                  <button
                    type="button"
                    onClick={() => {
                      onMessageMember(member.userId.toString());
                      onClose?.();
                    }}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white active:scale-95 transition-all shadow-md shadow-emerald-500/20 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Message
                  </button>
                </Magnet>
              )}

            {!canEdit && onSuggestEdit && !isPrivacyActive && (
              <button
                type="button"
                onClick={handleOpenSuggestForm}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 active:scale-95 transition-all shadow-sm cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Suggest
              </button>
            )}
          </div>
        </div>

        {/* Fullscreen Photo Lightbox */}
        <AnimatePresence>
          {lightboxPhoto && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLightboxPhoto(null)}
              className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-4"
            >
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Close photo preview"
                className="absolute top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
              <motion.img
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                src={lightboxPhoto.url}
                alt={lightboxPhoto.caption || 'Memory'}
                onClick={(e) => e.stopPropagation()}
                className="max-w-full max-h-[80dvh] rounded-2xl object-contain shadow-2xl border border-white/10"
              />
              {(lightboxPhoto.caption || lightboxPhoto.year) && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="mt-3 px-4 py-2 rounded-full bg-white/10 text-white text-xs font-medium backdrop-blur-md"
                >
                  {lightboxPhoto.year ? `${lightboxPhoto.year} — ` : ''}
                  {lightboxPhoto.caption || 'Family Memory'}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.aside>
    </div>
  );
}
