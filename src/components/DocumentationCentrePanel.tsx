import React, { useEffect, useState } from 'react';
import { collection, doc, getDocs, limit, query, serverTimestamp, setDoc } from 'firebase/firestore';
import { FileText, Save, Printer, AlertCircle } from 'lucide-react';
import { db } from '../lib/firebase';
import { DEFAULT_INSTITUTIONAL_DOCS } from '../data/institutionalDocs';
import { DOC_STATUS_LABELS, InstitutionalDoc, InstitutionalDocStatus } from '../types/kaamproof';

interface DocumentationCentrePanelProps {
  adminEmail: string;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const DocumentationCentrePanel: React.FC<DocumentationCentrePanelProps> = ({ adminEmail, onToast }) => {
  const [docs, setDocs] = useState<InstitutionalDoc[]>(DEFAULT_INSTITUTIONAL_DOCS);
  const [selectedSlug, setSelectedSlug] = useState(DEFAULT_INSTITUTIONAL_DOCS[0].slug);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getDocs(query(collection(db, 'institutional_docs'), limit(30)))
      .then((snap) => {
        if (snap.empty) return;
        const stored = new Map(snap.docs.map((d) => [d.id, d.data() as InstitutionalDoc]));
        setDocs(DEFAULT_INSTITUTIONAL_DOCS.map((def) => stored.get(def.slug) || def));
      })
      .catch(() => {
        // Keep local defaults visible
      });
  }, []);

  const current = docs.find((d) => d.slug === selectedSlug) || docs[0];

  const updateCurrent = (patch: Partial<InstitutionalDoc>) => {
    setDocs((prev) => prev.map((d) => (d.slug === current.slug ? { ...d, ...patch } : d)));
  };

  const handleSave = async () => {
    if (current.status === 'government_approved' && (!current.approvalReference || current.approvalReference.trim().length < 6)) {
      onToast('error', 'Documentary approval reference (min 6 characters) is mandatory before selecting Government Approved.');
      return;
    }
    setSaving(true);
    try {
      await setDoc(doc(db, 'institutional_docs', current.slug), {
        slug: current.slug,
        title: current.title,
        category: current.category,
        status: current.status,
        ...(current.approvalReference ? { approvalReference: current.approvalReference.trim() } : {}),
        featureScope: current.featureScope || 'mixed',
        body: current.body,
        version: current.version,
        updatedBy: adminEmail,
        updatedAt: serverTimestamp(),
      });
      onToast('success', `Saved "${current.title}" (${DOC_STATUS_LABELS[current.status]}).`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save document.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([
      `${current.title}\nStatus: ${DOC_STATUS_LABELS[current.status]}\nVersion: ${current.version}\nScope: ${current.featureScope || 'mixed'}\n${current.approvalReference ? `Approval Ref: ${current.approvalReference}\n` : ''}\n${current.body}`,
    ], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kaamproof_${current.slug}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold text-[#0D9488]">Editable Institutional Pack · 14 Documents</p>
        <h1 className="text-2xl font-bold text-[#142B4A]">Government Documentation Centre</h1>
        <p className="text-sm text-slate-600">
          Every document clearly separates existing functionality from proposed collaboration ideas. <strong>Government Approved</strong> requires a written documentary reference number.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-3 space-y-1 max-h-[640px] overflow-y-auto no-print">
          {docs.map((d) => {
            const active = d.slug === current.slug;
            return (
              <button
                key={d.slug}
                onClick={() => setSelectedSlug(d.slug)}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                  active ? 'bg-[#142B4A] text-white' : 'hover:bg-slate-50 text-[#142B4A]'
                }`}
              >
                <div className="flex items-start gap-2">
                  <FileText className="w-4 h-4 shrink-0 mt-0.5 opacity-80" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{d.title}</p>
                    <p className={`text-[10px] mt-0.5 ${active ? 'text-teal-200' : 'text-slate-500'}`}>
                      {DOC_STATUS_LABELS[d.status]} · {d.category}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#0D9488] uppercase tracking-wide">{current.category} · Scope: {current.featureScope || 'mixed'}</p>
              <h2 className="text-xl font-bold text-[#142B4A]">{current.title}</h2>
            </div>
            <div className="flex flex-wrap gap-2 no-print">
              <button onClick={handleDownloadTxt} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#142B4A] cursor-pointer">
                Download .TXT
              </button>
              <button onClick={() => window.print()} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#142B4A] cursor-pointer">
                <Printer className="w-3.5 h-3.5" /> Print / PDF
              </button>
              <button onClick={handleSave} disabled={saving} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold cursor-pointer disabled:opacity-60">
                <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 no-print">
            <label className="text-xs font-semibold text-slate-700">
              Document Status
              <select
                value={current.status}
                onChange={(e) => updateCurrent({ status: e.target.value as InstitutionalDocStatus })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                {Object.entries(DOC_STATUS_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Version
              <input
                value={current.version}
                onChange={(e) => updateCurrent({ version: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Approval Reference {current.status === 'government_approved' ? '*' : '(if approved)'}
              <input
                value={current.approvalReference || ''}
                onChange={(e) => updateCurrent({ approvalReference: e.target.value })}
                placeholder="Official letter / MoU ref"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
              />
            </label>
          </div>

          {current.status === 'government_approved' && (!current.approvalReference || current.approvalReference.trim().length < 6) && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              Documentary confirmation reference required before saving Government Approved status.
            </div>
          )}

          <textarea
            rows={20}
            value={current.body}
            onChange={(e) => updateCurrent({ body: e.target.value })}
            className="w-full rounded-xl border border-slate-300 p-4 text-sm text-slate-800 leading-relaxed font-sans focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>
      </div>
    </div>
  );
};
