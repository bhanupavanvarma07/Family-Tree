import React, { useState, useEffect } from 'react';
import {
  X,
  Save,
  Edit3,
  Upload,
  Loader2,
  Image as ImageIcon,
  Calendar,
  Sparkles,
  Plus,
  Trash2,
  ZoomIn,
  Check,
} from 'lucide-react';
import { uploadAPI } from '../../services/api.js';
import { formatChildOrder } from '../../utils/utils.js';
import { loadImageFromFile, cropAndCompressImage, compressAlbumPhoto } from '../../utils/imageUtils.js';

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80',
];

const EVENT_CATEGORIES = [
  { value: 'milestone', label: 'Milestone' },
  { value: 'education', label: 'Education' },
  { value: 'career', label: 'Career' },
  { value: 'marriage', label: 'Marriage' },
  { value: 'move', label: 'Relocation / Move' },
  { value: 'achievement', label: 'Achievement' },
  { value: 'memorial', label: 'Remembrance' },
];

export default function EditMemberModal({
  member,
  isOpen,
  onClose,
  onSaveMember,
}) {
  const [activeTab, setActiveTab] = useState('basic'); // 'basic' | 'media' | 'timeline'

  // Basic & Heritage fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [teluguName, setTeluguName] = useState('');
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
  const [intiperu, setIntiperu] = useState('');
  const [gotra, setGotra] = useState('');
  const [nativeVillage, setNativeVillage] = useState('');
  const [bio, setBio] = useState('');

  // Photo & Cropper & Album
  const [profileImage, setProfileImage] = useState('');
  const [cropDraft, setCropDraft] = useState(null); // { img, dataUrl, fileName, zoom, offsetX, offsetY }
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [gallery, setGallery] = useState([]);
  const [isAlbumUploading, setIsAlbumUploading] = useState(false);

  // Life Timeline
  const [lifeEvents, setLifeEvents] = useState([]);
  const [newEventYear, setNewEventYear] = useState('');
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventCat, setNewEventCat] = useState('milestone');
  const [newEventDesc, setNewEventDesc] = useState('');

  useEffect(() => {
    if (member && isOpen) {
      setActiveTab('basic');
      setCropDraft(null);
      setUploadError('');
      setFirstName(member.firstName || '');
      setLastName(member.lastName || '');
      setTeluguName(member.teluguName || '');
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
      setIntiperu(member.intiperu || '');
      setGotra(member.gotra || '');
      setNativeVillage(member.nativeVillage || '');
      setBio(member.bio || '');
      setProfileImage(member.profileImage || '');
      setGallery(Array.isArray(member.gallery) ? member.gallery : []);
      setLifeEvents(Array.isArray(member.lifeEvents) ? member.lifeEvents : []);
      setNewEventYear('');
      setNewEventTitle('');
      setNewEventCat('milestone');
      setNewEventDesc('');
    }
  }, [member, isOpen]);

  if (!isOpen || !member) return null;

  const handleAvatarFileSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      const { img, dataUrl } = await loadImageFromFile(file);
      setCropDraft({
        img,
        dataUrl,
        fileName: (file.name || 'avatar').replace(/\.[^.]+$/, '.jpg'),
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
      });
    } catch (err) {
      setUploadError(err.message || 'Could not load selected image.');
    }
  };

  const handleApplyCroppedAvatar = async () => {
    if (!cropDraft) return;
    setIsUploading(true);
    setUploadError('');
    try {
      const { dataUrl, file } = await cropAndCompressImage(cropDraft.img, {
        outputSize: 400,
        zoom: cropDraft.zoom,
        offsetX: cropDraft.offsetX,
        offsetY: cropDraft.offsetY,
        quality: 0.85,
        fileName: cropDraft.fileName,
      });

      try {
        const res = await uploadAPI.uploadImage(file || dataUrl);
        if (res.imageUrl) {
          setProfileImage(res.imageUrl);
        } else {
          setProfileImage(dataUrl);
        }
      } catch (uploadErr) {
        console.warn('Cloudinary fallback to compressed DataURL:', uploadErr);
        setProfileImage(dataUrl);
      }
      setCropDraft(null);
    } catch (err) {
      setUploadError(err.message || 'Failed to process image.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAlbumFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsAlbumUploading(true);
    try {
      const { dataUrl, file: compressedFile } = await compressAlbumPhoto(file, 960, 0.82);
      let finalUrl = dataUrl;
      try {
        const res = await uploadAPI.uploadImage(compressedFile);
        if (res.imageUrl) finalUrl = res.imageUrl;
      } catch (err) {
        // Safe compressed DataURL fallback
      }
      setGallery(prev => [
        ...prev.slice(0, 11),
        {
          id: `gal_${Date.now()}`,
          url: finalUrl,
          caption: file.name.replace(/\.[^.]+$/, ''),
          year: null,
        },
      ]);
    } catch (err) {
      setUploadError(err.message || 'Could not add photo to album.');
    } finally {
      setIsAlbumUploading(false);
    }
  };

  const handleAddLifeEvent = () => {
    if (!newEventTitle.trim()) return;
    setLifeEvents(prev => [
      ...prev,
      {
        id: `ev_${Date.now()}`,
        year: newEventYear ? parseInt(newEventYear, 10) : null,
        title: newEventTitle.trim(),
        category: newEventCat,
        description: newEventDesc.trim(),
      },
    ]);
    setNewEventYear('');
    setNewEventTitle('');
    setNewEventCat('milestone');
    setNewEventDesc('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!firstName.trim()) return;

    const updatedMember = {
      ...member,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      teluguName: teluguName.trim(),
      gender,
      isAlive,
      dateOfBirth: birthYear
        ? {
            year: parseInt(birthYear, 10),
            month: birthMonth ? parseInt(birthMonth, 10) : null,
            day: birthDay ? parseInt(birthDay, 10) : null,
            isApproximated: birthApprox,
          }
        : null,
      dateOfDeath:
        !isAlive && deathYear
          ? {
              year: parseInt(deathYear, 10),
              month: deathMonth ? parseInt(deathMonth, 10) : null,
              day: deathDay ? parseInt(deathDay, 10) : null,
              isApproximated: false,
            }
          : null,
      occupation: occupation.trim(),
      location: location.trim(),
      intiperu: intiperu.trim(),
      gotra: gotra.trim(),
      nativeVillage: nativeVillage.trim(),
      birthOrder: birthOrder ? parseInt(birthOrder, 10) : null,
      bio: bio.trim(),
      profileImage: profileImage.trim(),
      gallery,
      lifeEvents,
    };

    onSaveMember(updatedMember);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden max-h-[90vh] flex flex-col text-slate-900 dark:text-slate-100 transition-colors">
        {/* Header + Tabs */}
        <div className="p-6 pb-4 bg-slate-900 dark:bg-slate-950 text-white relative shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <Edit3 className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-bold text-white truncate pr-8">
              Edit Profile: {member.firstName} {member.lastName}
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Update details, Telugu heritage, cropped photos, album memories, and life timeline.
          </p>

          <div className="grid grid-cols-3 gap-1.5 mt-4 p-1 rounded-xl bg-white/10 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('basic')}
              className={`py-1.5 px-2 rounded-lg flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                activeTab === 'basic' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Profile &amp; Roots</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('media')}
              className={`py-1.5 px-2 rounded-lg flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                activeTab === 'media' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Photo &amp; Album</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('timeline')}
              className={`py-1.5 px-2 rounded-lg flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                activeTab === 'timeline' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Timeline ({lifeEvents.length})</span>
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 overflow-y-auto flex-1">
          {activeTab === 'basic' && (
            <>
              {/* Names + Telugu Name */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium bg-slate-50/60 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Last Name</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium bg-slate-50/60 dark:bg-slate-800"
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 bg-slate-50/60 dark:bg-slate-800 font-medium"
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 bg-slate-50/60 dark:bg-slate-800 font-medium"
                  >
                    <option value="true">Living</option>
                    <option value="false">Deceased</option>
                  </select>
                </div>
              </div>

              {/* Cultural & Lineage Heritage Fields */}
              <div className="p-3.5 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 space-y-2.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 block">
                  Ancestral &amp; Telugu Heritage (Optional)
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">Intiperu (House Name)</label>
                    <input
                      type="text"
                      value={intiperu}
                      onChange={(e) => setIntiperu(e.target.value)}
                      placeholder="e.g. Kakarlapudi"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-amber-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">Gotra / Lineage</label>
                    <input
                      type="text"
                      value={gotra}
                      onChange={(e) => setGotra(e.target.value)}
                      placeholder="e.g. Vasishta / Kasyapa"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-amber-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">Native Village / Town</label>
                    <input
                      type="text"
                      value={nativeVillage}
                      onChange={(e) => setNativeVillage(e.target.value)}
                      placeholder="e.g. Amalapuram, AP"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-amber-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">Telugu / Nickname</label>
                    <input
                      type="text"
                      value={teluguName}
                      onChange={(e) => setTeluguName(e.target.value)}
                      placeholder="e.g. Pedda Raju / చిట్టి"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-amber-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* Child Number / Birth Order */}
              <div className="p-3.5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/40 flex items-center justify-between gap-3">
                <div>
                  <label className="font-semibold text-slate-800 dark:text-slate-200 block text-xs">Child Number / Birth Order</label>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {birthOrder ? (
                      <span className="font-bold text-indigo-700 dark:text-indigo-300">★ {formatChildOrder(birthOrder, gender)}</span>
                    ) : (
                      'Optional (1 for 1st, 2 for 2nd)'
                    )}
                  </p>
                </div>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={birthOrder}
                  onChange={(e) => setBirthOrder(e.target.value)}
                  placeholder="1, 2"
                  className="w-24 px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-800 font-bold text-xs outline-none text-center"
                />
              </div>

              {/* Date of Birth */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2">
                <span className="font-semibold text-slate-800 dark:text-slate-200 block">Date of Birth</span>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    placeholder="Year (1950)"
                    value={birthYear}
                    onChange={(e) => setBirthYear(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium outline-none"
                  />
                  <input
                    type="number"
                    min="1"
                    max="12"
                    placeholder="Month (1-12)"
                    value={birthMonth}
                    onChange={(e) => setBirthMonth(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium outline-none"
                  />
                  <input
                    type="number"
                    min="1"
                    max="31"
                    placeholder="Day (1-31)"
                    value={birthDay}
                    onChange={(e) => setBirthDay(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium outline-none"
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

              {!isAlive && (
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 block">Date of Death</span>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      placeholder="Year"
                      value={deathYear}
                      onChange={(e) => setDeathYear(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium outline-none"
                    />
                    <input
                      type="number"
                      min="1"
                      max="12"
                      placeholder="Month"
                      value={deathMonth}
                      onChange={(e) => setDeathMonth(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium outline-none"
                    />
                    <input
                      type="number"
                      min="1"
                      max="31"
                      placeholder="Day"
                      value={deathDay}
                      onChange={(e) => setDeathDay(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Location & Occupation */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Current City</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Hyderabad, India"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium bg-slate-50/60 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Occupation</label>
                  <input
                    type="text"
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    placeholder="e.g. Architect"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium bg-slate-50/60 dark:bg-slate-800"
                  />
                </div>
              </div>

              {/* Bio */}
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Biography &amp; Notes</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Share achievements, family stories, and memories..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-indigo-500 font-medium bg-slate-50/60 dark:bg-slate-800 leading-relaxed"
                />
              </div>
            </>
          )}

          {activeTab === 'media' && (
            <div className="space-y-4">
              {/* Interactive Face Cropper & Compressed Upload */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-200">Profile Avatar (Auto-Compressed)</span>
                  {profileImage && (
                    <img src={profileImage} alt="" className="w-9 h-9 rounded-xl object-cover border border-slate-300 dark:border-slate-600" />
                  )}
                </div>

                {cropDraft ? (
                  <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 space-y-3">
                    <div className="flex items-center justify-between text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                      <span>Adjust Square Crop</span>
                      <button
                        type="button"
                        onClick={() => setCropDraft(null)}
                        className="text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        Cancel Crop
                      </button>
                    </div>

                    <div className="w-40 h-40 mx-auto rounded-2xl overflow-hidden border-2 border-indigo-500 relative bg-slate-950">
                      <img
                        src={cropDraft.dataUrl}
                        alt="Crop preview"
                        className="w-full h-full object-cover select-none"
                        style={{
                          transform: `scale(${cropDraft.zoom}) translate(${cropDraft.offsetX * 50}%, ${cropDraft.offsetY * 50}%)`,
                        }}
                      />
                    </div>

                    <div className="space-y-2 text-[11px]">
                      <div className="flex items-center gap-2">
                        <ZoomIn className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="w-12 text-slate-500">Zoom</span>
                        <input
                          type="range"
                          min="1"
                          max="2.5"
                          step="0.05"
                          value={cropDraft.zoom}
                          onChange={(e) => setCropDraft(prev => ({ ...prev, zoom: Number(e.target.value) }))}
                          className="flex-1 accent-indigo-600"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-16 text-slate-500 pl-5">Center X</span>
                        <input
                          type="range"
                          min="-0.5"
                          max="0.5"
                          step="0.02"
                          value={cropDraft.offsetX}
                          onChange={(e) => setCropDraft(prev => ({ ...prev, offsetX: Number(e.target.value) }))}
                          className="flex-1 accent-indigo-600"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-16 text-slate-500 pl-5">Center Y</span>
                        <input
                          type="range"
                          min="-0.5"
                          max="0.5"
                          step="0.02"
                          value={cropDraft.offsetY}
                          onChange={(e) => setCropDraft(prev => ({ ...prev, offsetY: Number(e.target.value) }))}
                          className="flex-1 accent-indigo-600"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={handleApplyCroppedAvatar}
                      className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                      <span>{isUploading ? 'Compressing & Uploading...' : 'Apply & Upload Photo'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 font-semibold cursor-pointer border border-indigo-200 dark:border-indigo-800">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload &amp; Crop</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleAvatarFileSelected} />
                    </label>
                    <input
                      type="url"
                      value={profileImage}
                      onChange={(e) => setProfileImage(e.target.value)}
                      placeholder="Or paste photo URL..."
                      className="flex-1 min-w-[160px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium outline-none"
                    />
                  </div>
                )}

                {uploadError && <p className="text-[11px] text-rose-500 font-semibold">{uploadError}</p>}

                <div className="flex items-center gap-1.5 pt-1 overflow-x-auto">
                  <span className="text-[10px] text-slate-400 shrink-0">Presets:</span>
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

              {/* Member Memory Album */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-200 block">Photo Memories Album ({gallery.length}/12)</span>
                    <span className="text-[10px] text-slate-400">Weddings, vintage scans, or family moments</span>
                  </div>
                  <label className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold flex items-center gap-1 cursor-pointer text-[11px]">
                    {isAlbumUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>Add Photo</span>
                    <input type="file" accept="image/*" disabled={isAlbumUploading} className="hidden" onChange={handleAlbumFileUpload} />
                  </label>
                </div>

                {gallery.length > 0 ? (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {gallery.map((item, idx) => (
                      <div key={item.id || idx} className="flex items-center gap-2.5 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                        <img src={item.url} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" />
                        <div className="flex-1 min-w-0 space-y-1">
                          <input
                            type="text"
                            value={item.caption || ''}
                            onChange={(e) =>
                              setGallery(prev => prev.map((g, i) => (i === idx ? { ...g, caption: e.target.value } : g)))
                            }
                            placeholder="Photo caption..."
                            className="w-full px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-medium outline-none"
                          />
                          <input
                            type="number"
                            value={item.year || ''}
                            onChange={(e) =>
                              setGallery(prev =>
                                prev.map((g, i) => (i === idx ? { ...g, year: e.target.value ? Number(e.target.value) : null } : g))
                              )
                            }
                            placeholder="Year (e.g. 1995)"
                            className="w-28 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[10px] outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setGallery(prev => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center py-4 text-[11px] text-slate-400 italic">No album photos added yet.</p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'timeline' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/50 space-y-2.5">
                <span className="font-bold text-indigo-900 dark:text-indigo-200 block">Add Life Milestone</span>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    placeholder="Year (1998)"
                    value={newEventYear}
                    onChange={(e) => setNewEventYear(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium outline-none"
                  />
                  <select
                    value={newEventCat}
                    onChange={(e) => setNewEventCat(e.target.value)}
                    className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium outline-none"
                  >
                    {EVENT_CATEGORIES.map(c => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  placeholder="Event title (e.g. Married in Tirupati / Joined Railways)"
                  value={newEventTitle}
                  onChange={(e) => setNewEventTitle(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium outline-none"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Short note (optional)"
                    value={newEventDesc}
                    onChange={(e) => setNewEventDesc(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddLifeEvent}
                    disabled={!newEventTitle.trim()}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              </div>

              {lifeEvents.length > 0 ? (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {[...lifeEvents]
                    .sort((a, b) => (a.year || 9999) - (b.year || 9999))
                    .map((ev, idx) => (
                      <div key={ev.id || idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            {ev.year && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-bold text-[10px]">
                                {ev.year}
                              </span>
                            )}
                            <span className="text-[10px] uppercase font-bold text-slate-400">{ev.category}</span>
                          </div>
                          <p className="font-bold text-slate-800 dark:text-slate-100 mt-1">{ev.title}</p>
                          {ev.description && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{ev.description}</p>}
                        </div>
                        <button
                          type="button"
                          onClick={() => setLifeEvents(prev => prev.filter(x => x.id !== ev.id))}
                          className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                </div>
              ) : (
                <p className="text-center py-6 text-slate-400 italic">No timeline milestones recorded yet.</p>
              )}
            </div>
          )}

          {/* Footer Submit */}
          <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-md transition-colors cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
