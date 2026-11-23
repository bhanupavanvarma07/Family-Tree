import React, { useState, useEffect } from 'react';
import { X, Save, Edit3, Image, Calendar, MapPin, Briefcase, Upload, Loader2 } from 'lucide-react';
import { uploadAPI } from '../../services/api.js';
import { formatChildOrder } from '../../utils/utils.js';

const PRESET_AVATARS = [
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80",
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80",
  "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=300&q=80",
  "https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?auto=format&fit=crop&w=300&q=80",
  "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=300&q=80",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80",
];

export default function EditMemberModal({
  member,
  isOpen,
  onClose,
  onSaveMember,
}) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState('male');
  const [isAlive, setIsAlive] = useState(true);
  const [birthOrder, setBirthOrder] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [birthDay, setBirthDay] = useState('');
  const [birthApprox, setBirthApprox] = useState(false);
  const [deathYear, setDeathYear] = useState('');
  const [deathMonth, setDeathMonth] = useState('');
  const [deathDay, setDeathDay] = useState('');
  const [occupation, setOccupation] = useState('');
  const [location, setLocation] = useState('');
  const [bio, setBio] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadError('');
    try {
      const res = await uploadAPI.uploadImage(file);
      if (res.imageUrl) {
        setProfileImage(res.imageUrl);
      }
    } catch (err) {
      console.warn('Cloudinary upload warning:', err);
      // Fallback: Read file as Data URL so the user is never blocked from adding a photo
      try {
        const reader = new FileReader();
        reader.onload = (loadEvt) => {
          if (loadEvt.target?.result) {
            setProfileImage(loadEvt.target.result);
          }
        };
        reader.readAsDataURL(file);
      } catch (fallbackErr) {
        setUploadError(err.message || 'Image upload failed');
      }
    } finally {
      setIsUploading(false);
    }
  };

  useEffect(() => {
    if (member) {
      setFirstName(member.firstName || '');
      setLastName(member.lastName || '');
      setGender(member.gender || 'male');
      setIsAlive(member.isAlive !== false);
      setBirthOrder(member.birthOrder !== undefined && member.birthOrder !== null ? member.birthOrder : '');
      setBirthYear(member.dateOfBirth?.year || '');
      setBirthMonth(member.dateOfBirth?.month || '');
      setBirthDay(member.dateOfBirth?.day || '');
      setBirthApprox(Boolean(member.dateOfBirth?.isApproximated));
      setDeathYear(member.dateOfDeath?.year || '');
      setDeathMonth(member.dateOfDeath?.month || '');
      setDeathDay(member.dateOfDeath?.day || '');
      setOccupation(member.occupation || '');
      setLocation(member.location || '');
      setBio(member.bio || '');
      setProfileImage(member.profileImage || '');
    }
  }, [member]);

  if (!isOpen || !member) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!firstName.trim()) return;

    const updatedMember = {
      ...member,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      gender,
      isAlive,
      dateOfBirth: birthYear ? {
        year: parseInt(birthYear, 10),
        month: birthMonth ? parseInt(birthMonth, 10) : null,
        day: birthDay ? parseInt(birthDay, 10) : null,
        isApproximated: birthApprox,
      } : null,
      dateOfDeath: (!isAlive && deathYear) ? {
        year: parseInt(deathYear, 10),
        month: deathMonth ? parseInt(deathMonth, 10) : null,
        day: deathDay ? parseInt(deathDay, 10) : null,
        isApproximated: false,
      } : null,
      occupation: occupation.trim(),
      location: location.trim(),
      birthOrder: birthOrder ? parseInt(birthOrder, 10) : null,
      bio: bio.trim(),
      profileImage: profileImage.trim(),
    };

    onSaveMember(updatedMember);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden max-h-[90vh] flex flex-col text-slate-900 dark:text-slate-100 transition-colors">
        {/* Header */}
        <div className="p-6 bg-slate-900 dark:bg-slate-950 text-white relative shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <Edit3 className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-bold text-white">Edit Profile: {member.firstName} {member.lastName}</h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Update biographical records, lifespan dates, and profile photographs.
          </p>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 overflow-y-auto flex-1">
          {/* Avatar selector */}
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Profile Photo</label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-semibold cursor-pointer border border-indigo-200/80 dark:border-indigo-800/80 transition-colors shrink-0">
                {isUploading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload to Cloudinary</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploading}
                  className="hidden"
                  onChange={handleFileUpload}
                />
              </label>

              <div className="flex-1 min-w-[180px] flex items-center gap-2">
                <input
                  type="url"
                  value={profileImage}
                  onChange={(e) => setProfileImage(e.target.value)}
                  placeholder="Or paste image URL (https://...)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
                {profileImage && (
                  <img src={profileImage} alt="" className="w-9 h-9 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700" />
                )}
              </div>
            </div>

            {uploadError && (
              <p className="text-[11px] text-rose-500 font-medium mt-1">{uploadError}</p>
            )}

            {/* Quick Presets */}
            <div className="flex items-center gap-1.5 mt-2 overflow-x-auto pb-1">
              <span className="text-[10px] text-slate-400 dark:text-slate-500 shrink-0">Presets:</span>
              {PRESET_AVATARS.map((url, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setProfileImage(url)}
                  className="w-6 h-6 rounded-lg overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 hover:scale-110 transition-transform"
                >
                  <img src={url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Names */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">First Name *</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Last Name</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>
          </div>

          {/* Gender & Living Status */}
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

          {/* Child Number / Birth Order */}
          <div className="p-3.5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/40 flex items-center justify-between gap-3">
            <div>
              <label className="font-semibold text-slate-800 dark:text-slate-200 block text-xs">Child Number / Birth Order</label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {birthOrder ? (
                  <span className="font-bold text-indigo-700 dark:text-indigo-300">★ Designated as {formatChildOrder(birthOrder, gender)}</span>
                ) : (
                  'Optional (e.g. 1 for 1st son/daughter, 2 for 2nd)'
                )}
              </p>
            </div>
            <div className="w-28 shrink-0">
              <input
                type="number"
                min="1"
                max="30"
                value={birthOrder}
                onChange={(e) => setBirthOrder(e.target.value)}
                placeholder="e.g. 1, 2"
                className="w-full px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold text-xs outline-none focus:border-indigo-500 text-center"
              />
            </div>
          </div>

          {/* Date of Birth */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2">
            <span className="font-semibold text-slate-800 dark:text-slate-200 block">Date of Birth</span>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                placeholder="Year (e.g. 1950)"
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-indigo-500"
              />
              <input
                type="number"
                min="1"
                max="12"
                placeholder="Month (1-12)"
                value={birthMonth}
                onChange={(e) => setBirthMonth(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-indigo-500"
              />
              <input
                type="number"
                min="1"
                max="31"
                placeholder="Day (1-31)"
                value={birthDay}
                onChange={(e) => setBirthDay(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-indigo-500"
              />
            </div>
            <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={birthApprox}
                onChange={(e) => setBirthApprox(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-0"
              />
              Date is approximate (Circa / ~)
            </label>
          </div>

          {/* Date of Death (if deceased) */}
          {!isAlive && (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2">
              <span className="font-semibold text-slate-800 dark:text-slate-200 block">Date of Death</span>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  placeholder="Year"
                  value={deathYear}
                  onChange={(e) => setDeathYear(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-indigo-500"
                />
                <input
                  type="number"
                  min="1"
                  max="12"
                  placeholder="Month"
                  value={deathMonth}
                  onChange={(e) => setDeathMonth(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-indigo-500"
                />
                <input
                  type="number"
                  min="1"
                  max="31"
                  placeholder="Day"
                  value={deathDay}
                  onChange={(e) => setDeathDay(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          )}

          {/* Location & Occupation */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. London, UK"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Occupation</label>
              <input
                type="text"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                placeholder="e.g. Architect"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>
          </div>

          {/* Biography */}
          <div>
            <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Biography & Family Notes</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Share historical achievements, stories, and milestones..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium text-slate-900 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800 placeholder:text-slate-400 dark:placeholder:text-slate-500 leading-relaxed"
            />
          </div>

          {/* Footer Submit */}
          <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-md transition-colors"
            >
              <Save className="w-3.5 h-3.5" /> Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
