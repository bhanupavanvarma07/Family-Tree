import React, { useState, useRef } from 'react';
import {
  X,
  Download,
  FileImage,
  FileCode,
  FileText,
  CheckCircle2,
  Loader2,
  Sparkles,
  Database,
  Upload,
  Printer,
  AlertCircle,
} from 'lucide-react';
import { exportTreeAsPNG, exportTreeAsSVG, exportTreeAsPDF } from '../../utils/exportTree.js';
import {
  exportFamilyToJSON,
  exportFamilyToGEDCOM,
  parseJSONBackup,
  parseGEDCOM,
} from '../../utils/gedcom.js';

export default function ExportModal({
  isOpen,
  onClose,
  familyName = 'family-tree',
  nodes = [],
  familyData = null,
  isDark = false,
  canEdit = true,
  onImportTree = null,
}) {
  const [tab, setTab] = useState('poster'); // 'poster' | 'backup'
  const [posterTheme, setPosterTheme] = useState(isDark ? 'dark' : 'light');
  const [includeBanner, setIncludeBanner] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [importPreview, setImportPreview] = useState(null);
  const [importError, setImportError] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const activeMemberCount = (familyData?.members || []).filter(m => !m.isDeleted).length;
  const familyKey = familyData?.familyInfo?._id || familyData?.familyInfo?.id || 'default';
  const sanitizedName = familyName.toLowerCase().replace(/[^a-z0-9]/g, '-') || 'family-tree';
  const backupStorageKey = `familytree_last_backup_${familyKey}`;

  let lastBackupLabel = 'Not backed up yet on this browser';
  try {
    const savedTs = localStorage.getItem(backupStorageKey);
    if (savedTs) {
      const daysAgo = Math.floor((Date.now() - Number(savedTs)) / (1000 * 60 * 60 * 24));
      lastBackupLabel =
        daysAgo <= 0
          ? 'Last backup saved today'
          : daysAgo === 1
            ? 'Last backup saved yesterday'
            : `Last backup ${daysAgo} days ago`;
    }
  } catch {}

  const recordBackupTimestamp = () => {
    try {
      localStorage.setItem(backupStorageKey, String(Date.now()));
    } catch {}
  };

  const handleExport = async (format, scale = 2) => {
    setIsExporting(true);
    setSuccessMsg('');
    try {
      const opts = {
        nodes,
        theme: posterTheme,
        familyName: includeBanner ? familyName : '',
        memberCount: activeMemberCount,
      };
      if (format === 'svg') {
        await exportTreeAsSVG(`${sanitizedName}-tree.svg`, opts);
      } else if (format === 'pdf') {
        await exportTreeAsPDF({ ...opts, familyName });
      } else {
        await exportTreeAsPNG(`${sanitizedName}-tree-${scale}x.png`, scale, opts);
      }
      setSuccessMsg(
        format === 'pdf'
          ? 'Print / Save PDF poster opened!'
          : `Full tree exported as ${format.toUpperCase()}!`
      );
      setTimeout(() => {
        setSuccessMsg('');
        onClose();
      }, 1400);
    } catch (err) {
      console.error('Export failed:', err);
      alert(err.message || 'Failed to export canvas. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    setImportPreview(null);

    try {
      const text = await file.text();
      const lower = file.name.toLowerCase();
      const parsed = lower.endsWith('.ged') || text.includes('0 HEAD')
        ? parseGEDCOM(text)
        : parseJSONBackup(text);

      setImportPreview({
        fileName: file.name,
        format: lower.endsWith('.ged') || text.includes('0 HEAD') ? 'GEDCOM' : 'JSON',
        data: parsed,
      });
    } catch (err) {
      setImportError(err.message || 'Could not parse backup file.');
    }
  };

  const handleConfirmImport = async () => {
    if (!importPreview || !onImportTree) return;
    setIsImporting(true);
    setImportError('');
    try {
      await onImportTree(importPreview.data);
      setImportPreview(null);
      setSuccessMsg(`Imported ${importPreview.data.members.length} members into tree!`);
      setTimeout(() => {
        setSuccessMsg('');
        onClose();
      }, 1400);
    } catch (err) {
      setImportError(err.message || 'Failed to import backup into database.');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden text-slate-900 dark:text-slate-100 transition-colors max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-6 bg-slate-900 dark:bg-slate-950 text-white relative shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <Download className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-bold text-white">Export &amp; Backup</h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Download full-tree high-resolution posters (no clipped branches) or GEDCOM / JSON backups.
          </p>

          {/* Tabs */}
          <div className="flex items-center gap-2 mt-4">
            <button
              type="button"
              onClick={() => setTab('poster')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                tab === 'poster'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white/10 text-slate-300 hover:bg-white/20'
              }`}
            >
              Poster (PNG / SVG / PDF)
            </button>
            <button
              type="button"
              onClick={() => setTab('backup')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                tab === 'backup'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white/10 text-slate-300 hover:bg-white/20'
              }`}
            >
              Backup &amp; Restore
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 text-xs bg-white dark:bg-slate-900 overflow-y-auto flex-1">
          {successMsg ? (
            <div className="py-8 text-center space-y-2 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-10 h-10 mx-auto animate-bounce" />
              <p className="font-bold text-sm">{successMsg}</p>
            </div>
          ) : tab === 'poster' ? (
            <div className="space-y-3">
              {/* Poster Options */}
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Background:</span>
                  <button
                    type="button"
                    onClick={() => setPosterTheme('light')}
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                      posterTheme === 'light'
                        ? 'bg-white text-indigo-700 shadow-sm border border-indigo-200'
                        : 'text-slate-500'
                    }`}
                  >
                    Light
                  </button>
                  <button
                    type="button"
                    onClick={() => setPosterTheme('dark')}
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                      posterTheme === 'dark'
                        ? 'bg-slate-900 text-amber-300 shadow-sm border border-slate-700'
                        : 'text-slate-500'
                    }`}
                  >
                    Dark
                  </button>
                </div>

                <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeBanner}
                    onChange={(e) => setIncludeBanner(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>Title Banner</span>
                </label>
              </div>

              <button
                disabled={isExporting}
                onClick={() => handleExport('png', 3)}
                className="w-full p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 hover:bg-indigo-50 dark:hover:bg-indigo-900/40 border border-indigo-100 dark:border-indigo-900/60 flex items-center gap-3.5 transition-all text-left cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-950 dark:text-indigo-200 text-xs">Print Quality PNG (3x Full Tree)</span>
                    <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase">Best</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Auto-fits all {activeMemberCount} members for framing &amp; reunion posters.
                  </p>
                </div>
              </button>

              <button
                disabled={isExporting}
                onClick={() => handleExport('png', 2)}
                className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center gap-3.5 transition-all text-left cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-800 dark:bg-slate-700 text-white flex items-center justify-center shrink-0">
                  <FileImage className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">WhatsApp / Web PNG (2x Scale)</span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Fast sharing across WhatsApp, email, and phones.
                  </p>
                </div>
              </button>

              <button
                disabled={isExporting}
                onClick={() => handleExport('pdf')}
                className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center gap-3.5 transition-all text-left cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                  <Printer className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">Print / Save as PDF Poster</span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Landscape print-ready layout with family header.
                  </p>
                </div>
              </button>

              <button
                disabled={isExporting}
                onClick={() => handleExport('svg')}
                className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center gap-3.5 transition-all text-left cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <FileCode className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">SVG Vector Graphic</span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Infinite zoom sharpness for large plotters.
                  </p>
                </div>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Export Backup Section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Download Tree Data
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {lastBackupLabel}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      exportFamilyToJSON(familyData, `${sanitizedName}-backup.json`);
                      recordBackupTimestamp();
                      setSuccessMsg('JSON backup downloaded!');
                    }}
                    className="p-3 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 hover:bg-indigo-100/80 border border-indigo-200 dark:border-indigo-800 text-left space-y-1 cursor-pointer"
                  >
                    <Database className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <p className="font-bold text-slate-900 dark:text-white">JSON Backup</p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">Full F@milyTree archive</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      exportFamilyToGEDCOM(familyData, `${sanitizedName}.ged`);
                      recordBackupTimestamp();
                      setSuccessMsg('GEDCOM (.ged) backup downloaded!');
                    }}
                    className="p-3 rounded-2xl bg-amber-50/80 dark:bg-amber-950/40 hover:bg-amber-100/80 border border-amber-200 dark:border-amber-800 text-left space-y-1 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <p className="font-bold text-slate-900 dark:text-white">GEDCOM (.ged)</p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">Universal genealogy standard</p>
                  </button>
                </div>
              </div>

              {/* Import / Restore Section */}
              {canEdit && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Import / Restore (.json or .ged)
                  </span>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,.ged,application/json,text/plain"
                    onChange={handleFileSelect}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-3 px-4 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Upload className="w-4 h-4 text-indigo-500" />
                    <span>Choose .json or .ged File</span>
                  </button>

                  {importError && (
                    <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{importError}</span>
                    </div>
                  )}

                  {importPreview && (
                    <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2.5">
                      <div>
                        <p className="font-bold text-emerald-900 dark:text-emerald-200">
                          Ready to import ({importPreview.format})
                        </p>
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                          {importPreview.data.members.length} members, {importPreview.data.unions.length} unions, {importPreview.data.relationships.length} links from &ldquo;{importPreview.fileName}&rdquo;.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isImporting}
                        onClick={handleConfirmImport}
                        className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        {isImporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                        <span>{isImporting ? 'Importing...' : 'Add Members to Current Tree'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {isExporting && (
            <div className="flex items-center justify-center gap-2 pt-2 text-indigo-600 dark:text-indigo-400 font-semibold">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Rendering full tree...</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
