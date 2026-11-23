import React, { useState } from 'react';
import { X, Download, FileImage, FileCode, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { exportTreeAsPNG, exportTreeAsSVG } from '../../utils/exportTree.js';

export default function ExportModal({
  isOpen,
  onClose,
  familyName = 'family-tree',
}) {
  const [isExporting, setIsExporting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const handleExport = async (format, scale = 2) => {
    setIsExporting(true);
    setSuccessMsg('');
    try {
      const sanitizedName = familyName.toLowerCase().replace(/[^a-z0-9]/g, '-');
      if (format === 'svg') {
        await exportTreeAsSVG(`${sanitizedName}-tree.svg`);
      } else {
        await exportTreeAsPNG(`${sanitizedName}-tree-${scale}x.png`, scale);
      }
      setSuccessMsg(`Tree successfully exported as ${format.toUpperCase()}!`);
      setTimeout(() => {
        setSuccessMsg('');
        onClose();
      }, 1500);
    } catch (err) {
      console.error("Export failed:", err);
      alert("Failed to export canvas image. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden text-slate-900 dark:text-slate-100 transition-colors">
        {/* Header */}
        <div className="p-6 bg-slate-900 dark:bg-slate-950 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <Download className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-bold text-white">Export Family Tree</h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Download high-resolution image formats suitable for framing, sharing, or digital archiving.
          </p>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4 text-xs bg-white dark:bg-slate-900">
          {successMsg ? (
            <div className="py-8 text-center space-y-2 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-10 h-10 mx-auto animate-bounce" />
              <p className="font-bold text-sm">{successMsg}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Option 1: High Res 3x Print */}
              <button
                disabled={isExporting}
                onClick={() => handleExport('png', 3)}
                className="w-full p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 hover:bg-indigo-50 dark:hover:bg-indigo-900/40 border border-indigo-100 dark:border-indigo-900/60 flex items-center gap-3.5 transition-all text-left group"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-950 dark:text-indigo-200 text-xs">Print Quality PNG (3x Scale)</span>
                    <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase">Recommended</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Ultra-sharp 300 DPI resolution, ideal for physical posters and albums.
                  </p>
                </div>
              </button>

              {/* Option 2: Web PNG 2x */}
              <button
                disabled={isExporting}
                onClick={() => handleExport('png', 2)}
                className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100/80 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center gap-3.5 transition-all text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-800 dark:bg-slate-700 text-white flex items-center justify-center shrink-0">
                  <FileImage className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">Standard Web PNG (2x Scale)</span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Optimized for social sharing, messaging apps, and email attachments.
                  </p>
                </div>
              </button>

              {/* Option 3: SVG Vector */}
              <button
                disabled={isExporting}
                onClick={() => handleExport('svg')}
                className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100/80 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center gap-3.5 transition-all text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <FileCode className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">SVG Vector Graphic</span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Scalable vector format that never loses sharpness at any zoom level.
                  </p>
                </div>
              </button>
            </div>
          )}

          {isExporting && (
            <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-300 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-indigo-400" />
              <span>Rendering canvas pixels...</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
