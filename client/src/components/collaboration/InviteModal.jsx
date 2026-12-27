import React, { useState } from 'react';
import { X, Mail, Link as LinkIcon, Check, Copy, UserCheck, Shield, AlertCircle, Trash2, KeyRound, Share2 } from 'lucide-react';

export default function InviteModal({
  isOpen,
  onClose,
  unclaimedMembers,
  onSendInvite,
  pendingInvites = [],
  onRevokeInvite,
  familyCode = '',
  familyName = 'Family Tree',
}) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('editor');
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [generatedLink, setGeneratedLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [inviteError, setInviteError] = useState('');

  if (!isOpen) return null;

  const handleCopyCode = () => {
    if (familyCode) {
      navigator.clipboard.writeText(familyCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleCopyDirectLink = () => {
    const directLink = `${window.location.origin}/tree?join=${familyCode}`;
    navigator.clipboard.writeText(directLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleShareWhatsApp = () => {
    const message = `Hey! Join our family tree "${familyName}" using Family ID: ${familyCode}\nOr open this link: ${window.location.origin}/tree?join=${familyCode}`;
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !onSendInvite) return;
    setInviteError('');
    setIsSubmitting(true);
    try {
      const result = await onSendInvite({
        email: email.trim(),
        role,
        claimedMemberId: selectedMemberId || null,
      });
      if (result?.inviteLink) {
        setGeneratedLink(result.inviteLink);
      } else if (result?.rawToken) {
        setGeneratedLink(`${window.location.origin}/invite/${result.rawToken}`);
      }
      setEmail('');
    } catch (err) {
      setInviteError(err.message || 'Could not generate invitation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = () => {
    if (generatedLink) {
      navigator.clipboard.writeText(generatedLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh] text-slate-900 dark:text-slate-100 transition-colors">
        {/* Header */}
        <div className="p-6 bg-slate-900 dark:bg-slate-950 text-white relative shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <Mail className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-bold text-white">Invite Family Collaborators</h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Invite family members to view or collaboratively edit the {familyName} tree.
          </p>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
          {/* Universal Family ID Quick Share */}
          {familyCode && (
            <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/80 via-purple-50/50 to-indigo-50/80 dark:from-indigo-950/40 dark:via-purple-950/30 dark:to-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 dark:text-indigo-400 flex items-center gap-1">
                    <KeyRound className="w-3 h-3" /> Unique Family ID
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-lg font-extrabold text-indigo-950 dark:text-indigo-200 font-mono tracking-wider">
                      {familyCode}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold hover:bg-indigo-50 dark:hover:bg-indigo-900/50 flex items-center gap-1 transition-colors shadow-xs"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCode ? 'Copied!' : 'Copy ID'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShareWhatsApp}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 flex items-center gap-1 transition-colors shadow-xs"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-indigo-100/60 dark:border-indigo-900/40 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Relatives enter this ID to join with View-Only access (Owners can promote to Editor).</span>
                <button
                  type="button"
                  onClick={handleCopyDirectLink}
                  className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline shrink-0 flex items-center gap-1 ml-2"
                >
                  <LinkIcon className="w-3 h-3" />
                  <span>{copiedLink ? 'Link Copied!' : 'Copy Join Link'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Divider */}
          <div className="relative flex items-center justify-center">
            <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
            <span className="bg-white dark:bg-slate-900 px-3 text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 absolute">
              Or Invite by Email
            </span>
          </div>

          {/* Form to Send Invite */}
          <form onSubmit={handleSubmit} className="space-y-4 text-slate-900 dark:text-slate-100">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Invitee Email Address *</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="relative@example.com"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Access Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 bg-slate-50/60 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium"
                >
                  <option value="editor" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Editor (Can add & edit)</option>
                  <option value="viewer" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">Viewer (View-only)</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Link to Card (Optional)</label>
                <select
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 bg-slate-50/60 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium truncate"
                >
                  <option value="" className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">None (Claim later)</option>
                  {unclaimedMembers.map(m => (
                    <option key={m.id} value={m.id} className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800">
                      {m.firstName} {m.lastName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {inviteError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 flex items-center gap-2 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{inviteError}</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-md transition-colors disabled:opacity-60"
              >
                {isSubmitting ? 'Generating...' : 'Generate Invitation Link'}
              </button>
            </div>
          </form>

          {/* Generated Shareable Link Card */}
          {generatedLink && (
            <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-900/60 space-y-2 animate-in fade-in">
              <span className="font-bold text-indigo-950 dark:text-indigo-200 block text-xs">Shareable Invitation Link Generated:</span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={generatedLink}
                  className="flex-1 bg-white dark:bg-slate-800 px-3 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 text-[11px] font-mono text-indigo-900 dark:text-indigo-200 outline-none select-all"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shrink-0 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
              <p className="text-[10px] text-indigo-600/80 dark:text-indigo-400">Link expires in 7 days and can only be used once.</p>
            </div>
          )}

          {/* Pending Invitations List */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs">Pending Invitations ({pendingInvites.length})</h4>
            {pendingInvites.length > 0 ? (
              <div className="space-y-2">
                {pendingInvites.map(inv => (
                  <div
                    key={inv.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{inv.email}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 capitalize">
                        Role: <span className="font-semibold text-indigo-600 dark:text-indigo-400">{inv.role}</span> • Sent {inv.sentTime || 'recently'}
                      </p>
                    </div>

                    <button
                      onClick={() => onRevokeInvite(inv.id)}
                      title="Revoke invitation"
                      className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-400 dark:text-slate-500 italic text-xs">No pending invitations.</p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
