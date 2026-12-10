import React, { useState } from 'react';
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
} from 'lucide-react';
import { formatGenDate, formatLifespan, formatChildOrder } from '../../utils/utils.js';

export default function ProfileDrawer({
  member,
  unions,
  relationships,
  allMembers,
  currentUserId,
  privacyMode,
  isOpen,
  onClose,
  onFocusMember,
  onClaimProfile,
  onQuickAdd,
  onEditProfile,
  onSoftDeleteMember,
  onFindRelationship,
  canEdit = true,
}) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  if (!isOpen || !member) return null;

  const isMale = member.gender === 'male';
  const isDeceased = !member.isAlive;
  const isClaimedByMe = member.userId === currentUserId;
  const isClaimed = Boolean(member.userId);
  const isPrivacyActive = privacyMode === 'viewer' && member.isAlive;

  // Find parents
  const parentLinks = relationships.filter(r => r.childId === member.id);
  const parents = [];
  parentLinks.forEach(rel => {
    if (rel.singleParentId) {
      const p = allMembers.find(m => m.id === rel.singleParentId && !m.isDeleted);
      if (p) parents.push({ ...p, relationType: rel.relationshipType });
    }
    if (rel.unionId) {
      const u = unions.find(x => x.id === rel.unionId);
      if (u) {
        const p1 = allMembers.find(m => m.id === u.partner1Id && !m.isDeleted);
        const p2 = allMembers.find(m => m.id === u.partner2Id && !m.isDeleted);
        if (p1 && !parents.some(x => x.id === p1.id)) parents.push({ ...p1, relationType: rel.relationshipType });
        if (p2 && !parents.some(x => x.id === p2.id)) parents.push({ ...p2, relationType: rel.relationshipType });
      }
    }
  });

  // Find partners
  const memberUnions = unions.filter(u => u.partner1Id === member.id || u.partner2Id === member.id);
  const partners = memberUnions.map(u => {
    const partnerId = u.partner1Id === member.id ? u.partner2Id : u.partner1Id;
    const partner = allMembers.find(m => m.id === partnerId && !m.isDeleted);
    return {
      partner,
      union: u,
    };
  }).filter(p => Boolean(p.partner));

  // Find children
  const children = [];
  memberUnions.forEach(u => {
    const childRels = relationships.filter(r => r.unionId === u.id);
    childRels.forEach(rel => {
      const child = allMembers.find(m => m.id === rel.childId && !m.isDeleted);
      if (child && !children.some(c => c.id === child.id)) {
        children.push({ ...child, relationType: rel.relationshipType, withUnion: u });
      }
    });
  });
  relationships.filter(r => r.singleParentId === member.id).forEach(rel => {
    const child = allMembers.find(m => m.id === rel.childId && !m.isDeleted);
    if (child && !children.some(c => c.id === child.id)) {
      children.push({ ...child, relationType: rel.relationshipType });
    }
  });

  const handleDelete = () => {
    onSoftDeleteMember(member.id);
    setShowDeleteConfirm(false);
    onClose();
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out text-slate-900 dark:text-slate-100">
      {/* Top Banner Header */}
      <div className="relative p-6 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white shrink-0">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-start gap-4">
          <div className="relative">
            {member.profileImage ? (
              <img
                src={member.profileImage}
                alt={member.firstName}
                className="w-18 h-18 rounded-2xl object-cover border-2 border-white/20 shadow-md"
              />
            ) : (
              <div className="w-18 h-18 rounded-2xl bg-indigo-500/30 border-2 border-white/20 flex items-center justify-center font-bold text-2xl text-white">
                {member.firstName?.[0]}{member.lastName?.[0]}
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

          <div className="flex-1 min-w-0 pr-6">
            <h2 className="text-xl font-bold truncate">
              {member.firstName} {member.lastName}
            </h2>
            
            <p className="text-xs text-indigo-200/80 font-medium mt-0.5">
              {isPrivacyActive ? "Living Individual" : formatLifespan(member.dateOfBirth, member.dateOfDeath, member.isAlive)}
            </p>

            <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/10 text-white backdrop-blur-sm">
                Generation {member.generation || 1}
              </span>
              {member.birthOrder && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-200 border border-amber-400/30">
                  {formatChildOrder(member.birthOrder, member.gender)}
                </span>
              )}
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${isDeceased ? 'bg-slate-700 text-slate-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                {isDeceased ? 'Deceased' : 'Living'}
              </span>
              {isClaimedByMe && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/30 text-indigo-200 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-indigo-300" /> This is You
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Drawer Scroll Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-white dark:bg-slate-900">
        {/* Privacy Warning Banner */}
        {isPrivacyActive && (
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-300">
            <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>Living Member Privacy is active. Sensitive personal records are protected from general viewers.</span>
          </div>
        )}

        {/* Claim Profile Banner if unclaimed */}
        {!isClaimed && (
          <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/40 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">Is this you?</p>
              <p className="text-[11px] text-indigo-600/80 dark:text-indigo-300/80">Claim this profile to manage your personal record.</p>
            </div>
            <button
              onClick={() => onClaimProfile(member.id)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shrink-0 shadow-sm"
            >
              Claim Profile
            </button>
          </div>
        )}

        {/* Vital Information */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Vital Details</h4>
            {canEdit && (
              <button
                onClick={() => onEditProfile(member)}
                className="flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300"
              >
                <Edit3 className="w-3 h-3" /> Edit Profile
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            {member.birthOrder && (
              <div className="p-3 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/40 col-span-2">
                <span className="text-slate-400 dark:text-slate-500 block mb-1">Child Number / Order</span>
                <span className="font-bold text-indigo-900 dark:text-indigo-300 text-xs flex items-center gap-1.5">
                  ★ {formatChildOrder(member.birthOrder, member.gender)} in Family
                </span>
              </div>
            )}

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <span className="text-slate-400 dark:text-slate-500 block mb-1">Date of Birth</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                {isPrivacyActive ? "Restricted" : formatGenDate(member.dateOfBirth)}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <span className="text-slate-400 dark:text-slate-500 block mb-1">Date of Death</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                {isDeceased ? formatGenDate(member.dateOfDeath) : 'Living'}
              </span>
            </div>

            {member.location && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <span className="text-slate-400 dark:text-slate-500 block mb-1">Location</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  {isPrivacyActive ? "Private" : member.location}
                </span>
              </div>
            )}

            {member.occupation && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <span className="text-slate-400 dark:text-slate-500 block mb-1">Occupation</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  {member.occupation}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Biography */}
        {member.bio && !isPrivacyActive && (
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Biography & Family Notes</h4>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {member.bio}
            </div>
          </div>
        )}

        {/* Family Connections */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Immediate Relations</h4>

          {/* Parents */}
          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Parents ({parents.length})</span>
            {parents.length > 0 ? (
              <div className="space-y-1.5">
                {parents.map(p => (
                  <div key={p.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{p.firstName} {p.lastName}</span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 capitalize">{p.relationType || 'parent'}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 dark:text-slate-500 italic">No parent records recorded</p>
            )}
          </div>

          {/* Partners */}
          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Partners / Spouses ({partners.length})</span>
            {partners.length > 0 ? (
              <div className="space-y-1.5">
                {partners.map(({ partner, union }) => (
                  <div key={union.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{partner.firstName} {partner.lastName}</span>
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded capitalize ${union.status === 'divorced' ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400' : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400'}`}>
                      {union.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 dark:text-slate-500 italic">No partner records recorded</p>
            )}
          </div>

          {/* Children */}
          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Children ({children.length})</span>
            {children.length > 0 ? (
              <div className="space-y-1.5">
                {children.map(child => (
                  <div key={child.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{child.firstName} {child.lastName}</span>
                    <span className="text-[10px] font-medium text-indigo-600 dark:text-indigo-400 capitalize bg-indigo-50 dark:bg-indigo-950/50 px-1.5 py-0.5 rounded">
                      {child.relationType}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 dark:text-slate-500 italic">No children recorded</p>
            )}
          </div>
        </div>

        {/* Soft Delete Confirmation Modal / Inline Alert */}
        {canEdit && (
          showDeleteConfirm ? (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs space-y-3 animate-in fade-in">
              <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300 font-bold">
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <span>Soft-delete this family member?</span>
              </div>
              <p className="text-[11px] text-rose-700 dark:text-rose-300/80">
                {member.firstName} will be moved to the Family Archive. Their connected children and unions will remain safely preserved and can be restored anytime.
              </p>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-800 text-slate-700 dark:text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700"
                >
                  Yes, Move to Archive
                </button>
              </div>
            </div>
          ) : (
            <div className="pt-2">
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 font-medium p-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Move to Archive (Soft Delete)
              </button>
            </div>
          )
        )}
      </div>

      {/* Footer Quick Actions */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/90 flex flex-col gap-2 shrink-0">
        {canEdit && (
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => onQuickAdd(member, 'parent')}
              className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shadow-sm"
            >
              <UserPlus className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" /> + Parent
            </button>
            <button
              onClick={() => onQuickAdd(member, 'partner')}
              className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shadow-sm"
            >
              <Heart className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400" /> + Partner
            </button>
            <button
              onClick={() => onQuickAdd(member, 'child')}
              className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shadow-sm"
            >
              <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> + Child
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            onClick={() => onFocusMember(member.id)}
            className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-sm"
          >
            <Focus className="w-3.5 h-3.5" /> Focus View
          </button>
          {onFindRelationship && (
            <button
              onClick={() => onFindRelationship(member)}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shadow-sm"
            >
              <span>Relation</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
