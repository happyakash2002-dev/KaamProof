import React, { useEffect, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { MapPin, Save, AlertCircle, Plus } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { db } from '../lib/firebase';
import {
  CandidateDoc,
  EmployerDoc,
  EmploymentRecordDoc,
  InterviewDoc,
  PilotProgramDoc,
  TrainingPartnerDoc,
  UTTARAKHAND_PILOT_CONFIG,
} from '../types/kaamproof';

interface UttarakhandPilotPanelProps {
  candidates: CandidateDoc[];
  employers: EmployerDoc[];
  partners: TrainingPartnerDoc[];
  interviews: InterviewDoc[];
  employments: EmploymentRecordDoc[];
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const UttarakhandPilotPanel: React.FC<UttarakhandPilotPanelProps> = ({
  candidates,
  employers,
  partners,
  interviews,
  employments,
  onToast,
}) => {
  const [pilot, setPilot] = useState<PilotProgramDoc>({
    id: UTTARAKHAND_PILOT_CONFIG.id,
    name: UTTARAKHAND_PILOT_CONFIG.name,
    state: UTTARAKHAND_PILOT_CONFIG.state,
    durationMonths: UTTARAKHAND_PILOT_CONFIG.durationMonths,
    status: UTTARAKHAND_PILOT_CONFIG.status,
    disclaimer: UTTARAKHAND_PILOT_CONFIG.disclaimer,
    targets: { ...UTTARAKHAND_PILOT_CONFIG.targets },
    districts: [...UTTARAKHAND_PILOT_CONFIG.districts],
    roles: [...UTTARAKHAND_PILOT_CONFIG.roles],
  });
  const [newDistrict, setNewDistrict] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getDoc(doc(db, 'pilot_programs', UTTARAKHAND_PILOT_CONFIG.id))
      .then((snap) => {
        if (snap.exists()) {
          setPilot({ id: snap.id, ...(snap.data() as Omit<PilotProgramDoc, 'id'>) });
        }
      })
      .catch(() => {
        // Default config remains active
      });
  }, []);

  const lowerDistricts = pilot.districts.map((d) => d.toLowerCase());
  const matchDistrict = (txt?: string) => {
    if (!txt) return false;
    const l = txt.toLowerCase();
    return lowerDistricts.some((d) => l.includes(d));
  };

  const pilotCandidates = candidates.filter((c) => c.state === pilot.state || matchDistrict(c.city));
  const pilotEmployers = employers.filter((e) => e.registeredLocation.toLowerCase().includes(pilot.state.toLowerCase()) || matchDistrict(e.registeredLocation));
  const pilotPartners = partners.filter((p) => p.location.toLowerCase().includes(pilot.state.toLowerCase()) || matchDistrict(p.location));
  const pilotCandIds = new Set(pilotCandidates.map((c) => c.userId || c.id));
  const pilotInterviews = interviews.filter((i) => pilotCandIds.has(i.candidateId));
  const pilotPlacements = employments.filter((e) => e.state === pilot.state || matchDistrict(e.district));

  const chartData = [
    { metric: 'Candidates', target: pilot.targets.candidates, actual: pilotCandidates.length },
    { metric: 'Employers', target: pilot.targets.employers, actual: pilotEmployers.length },
    { metric: 'Partners', target: pilot.targets.trainingPartners, actual: pilotPartners.length },
    { metric: 'Interviews', target: pilot.targets.interviews, actual: pilotInterviews.length },
    { metric: 'Placements', target: pilot.targets.placements, actual: pilotPlacements.length },
  ];

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'pilot_programs', pilot.id), {
        name: pilot.name.trim(),
        state: pilot.state.trim(),
        durationMonths: Number(pilot.durationMonths),
        status: pilot.status,
        disclaimer: pilot.disclaimer || UTTARAKHAND_PILOT_CONFIG.disclaimer,
        targets: pilot.targets,
        actuals: {
          candidates: pilotCandidates.length,
          employers: pilotEmployers.length,
          trainingPartners: pilotPartners.length,
          interviews: pilotInterviews.length,
          placements: pilotPlacements.length,
        },
        districts: pilot.districts,
        roles: pilot.roles,
        updatedAt: serverTimestamp(),
      });
      onToast('success', 'Pilot configuration saved.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save pilot config.');
    } finally {
      setSaving(false);
    }
  };

  const addDistrict = () => {
    const clean = newDistrict.trim();
    if (!clean || pilot.districts.includes(clean)) return;
    setPilot((p) => ({ ...p, districts: [...p.districts, clean] }));
    setNewDistrict('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0D9488]">Configurable State Pilot Tracker</p>
          <h1 className="text-2xl font-bold text-[#142B4A]">{pilot.name}</h1>
          <p className="text-sm text-slate-600">State: {pilot.state} · Proposed duration: {pilot.durationMonths} months</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#142B4A] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
        >
          <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Pilot Config'}
        </button>
      </div>

      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-2.5 text-xs text-amber-950">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
        <p><strong>Disclaimer:</strong> {pilot.disclaimer}</p>
      </div>

      {/* Live Actuals vs Planning Targets */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Candidates', actual: pilotCandidates.length, target: pilot.targets.candidates },
          { label: 'Employers', actual: pilotEmployers.length, target: pilot.targets.employers },
          { label: 'Job Roles', actual: pilot.roles.length, target: pilot.targets.jobRoles },
          { label: 'Training Partners', actual: pilotPartners.length, target: pilot.targets.trainingPartners },
          { label: 'Interviews', actual: pilotInterviews.length, target: pilot.targets.interviews },
          { label: 'Placements', actual: pilotPlacements.length, target: pilot.targets.placements },
        ].map((item) => (
          <div key={item.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-[11px] text-slate-500">{item.label}</p>
            <p className="mt-1 text-xl font-extrabold font-mono text-[#142B4A] tabular-nums">
              {item.actual} <span className="text-xs font-normal text-slate-400">/ {item.target}</span>
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-bold text-[#142B4A] mb-4">Planning targets vs live platform records</h2>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="metric" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Legend />
                <Bar dataKey="target" name="Planning Target" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actual" name="Live Records" fill="#0D9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#142B4A]">District breakdown & expansion</h2>
          <div className="divide-y divide-slate-100">
            {pilot.districts.map((dist) => {
              const count = candidates.filter((c) => c.city.toLowerCase() === dist.toLowerCase()).length;
              const placed = employments.filter((e) => (e.district || '').toLowerCase() === dist.toLowerCase()).length;
              return (
                <div key={dist} className="py-2.5 flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-semibold text-[#142B4A]">
                    <MapPin className="w-3.5 h-3.5 text-[#0D9488]" /> {dist}
                  </span>
                  <span className="text-xs font-mono text-slate-600">
                    {count} candidates · {placed} joined
                  </span>
                </div>
              );
            })}
          </div>
          <div className="flex gap-2 pt-2">
            <input
              value={newDistrict}
              onChange={(e) => setNewDistrict(e.target.value)}
              placeholder="Add district/hub for expansion..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <button onClick={addDistrict} className="px-3 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </div>
      </div>

      {/* Roles & Editable Targets */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-[#142B4A]">Initial target roles & configurable planning values</h2>
        <div className="flex flex-wrap gap-2">
          {pilot.roles.map((r) => (
            <span key={r} className="px-3 py-1 rounded-md border border-slate-200 bg-[#F7F9FC] text-xs font-semibold text-[#142B4A]">
              {r}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
          {(['candidates', 'employers', 'jobRoles', 'trainingPartners', 'interviews', 'placements'] as const).map((k) => (
            <label key={k} className="text-[11px] font-semibold text-slate-600 capitalize">
              Target {k}
              <input
                type="number"
                min={1}
                value={pilot.targets[k]}
                onChange={(e) => setPilot((p) => ({ ...p, targets: { ...p.targets, [k]: Number(e.target.value) || 0 } }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-mono"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};
