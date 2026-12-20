'use client';

import { useCallback, useState } from 'react';
import { Camera, ChevronDown, UserPlus } from 'lucide-react';
import { useI18n } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';
import type { AdminCrew, AdminJob } from '@/components/admin/types';

function actionsFor(status: string) {
  return {
    confirm: status === 'new',
    start: status === 'confirmed' || status === 'assigned',
    complete: status === 'in_progress' || status === 'assigned' || status === 'confirmed',
    cancel: status !== 'completed' && status !== 'cancelled',
  };
}

export function JobCard({
  job,
  crews,
  onChanged,
}: {
  job: AdminJob;
  crews: AdminCrew[];
  onChanged: () => Promise<void> | void;
}) {
  const { c, locale } = useI18n();
  const a = c.adminPage;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [crewNote, setCrewNote] = useState(job.crew_note ?? '');
  const [crewId, setCrewId] = useState(job.assigned_crew_id ? String(job.assigned_crew_id) : '');
  const [phase, setPhase] = useState<'before' | 'after'>('after');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const patch = useCallback(
    async (body: Record<string, unknown>) => {
      setBusy(true);
      setError(null);
      const result = await apiFetch(`/api/admin/jobs/${job.id}`, { method: 'PATCH', body: JSON.stringify(body) });
      setBusy(false);
      if (!result.ok) {
        setError(result.error || c.errors.GENERIC);
        return false;
      }
      await onChanged();
      return true;
    },
    [c.errors.GENERIC, job.id, onChanged],
  );

  const upload = async () => {
    if (!file) return;
    setUploading(true);
    setError(null);
    const body = new FormData();
    body.set('phase', phase);
    body.set('file', file);
    body.set('takenAt', new Date().toISOString());
    const response = await fetch(`/api/admin/jobs/${job.id}/photos`, { method: 'POST', body });
    const payload = await response.json().catch(() => ({}));
    setUploading(false);
    if (!response.ok) {
      setError(payload?.error || c.errors.GENERIC);
      return;
    }
    setFile(null);
    await onChanged();
  };

  const actions = actionsFor(job.status);
  const canUpload = job.status !== 'cancelled' && job.status !== 'completed';

  return (
    <li className="card overflow-hidden">
      <button
        type="button"
        className="flex w-full items-start justify-between gap-3 p-4 text-start"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">
            <span className="bdi-ltr">{job.reference}</span>
            {' · '}
            <span className="badge-status">{(c.labels.statuses as Record<string, string>)[job.status]}</span>
            {job.is_demo ? <span className="badge-demo ms-1">{c.common.demoBadge}</span> : null}
          </p>
          <p className="mt-1 truncate font-semibold text-forest-950">{job.customer_name}</p>
          <p className="mt-0.5 text-sm text-ink/65">
            {job.preferred_date} · <span className="bdi-ltr">{job.time_slot}</span> · {(c.labels.areas as Record<string, string>)[job.area]}
          </p>
          <p className="mt-0.5 text-xs text-ink/55">
            {job.crew_name ?? a.unassigned} · {job.photo_count} {a.photos}
          </p>
        </div>
        <ChevronDown aria-hidden="true" className={`h-5 w-5 shrink-0 text-ink/45 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open ? (
        <div className="border-t border-forest-950/10 p-4">
          {error ? (
            <p className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
              {error}
            </p>
          ) : null}
          {done ? (
            <p className="mb-3 rounded-xl border border-mint-300 bg-mint-50 px-3 py-2 text-sm font-semibold text-forest-800" role="status">
              {done}
            </p>
          ) : null}

          <dl className="grid gap-1.5 text-sm text-ink/70 sm:grid-cols-2">
            <div><dt className="inline font-semibold">{a.phone}: </dt><dd className="bdi-ltr inline">{job.customer_phone}</dd></div>
            <div><dt className="inline font-semibold">{a.address}: </dt><dd className="inline">{job.address || '—'}</dd></div>
            <div><dt className="inline font-semibold">{a.roof}: </dt><dd className="inline">{(c.labels.roof as Record<string, string>)[job.roof_type]}</dd></div>
            <div><dt className="inline font-semibold">{a.panels}: </dt><dd className="inline">{job.panel_count}</dd></div>
            <div><dt className="inline font-semibold">{a.package}: </dt><dd className="inline">{(c.labels.packages as Record<string, string>)[job.package]}</dd></div>
            <div><dt className="inline font-semibold">{a.payment}: </dt><dd className="inline">{(c.labels.payments as Record<string, string>)[job.payment_method] ?? job.payment_method}</dd></div>
          </dl>

          {job.status !== 'completed' && job.status !== 'cancelled' ? (
            <div className="mt-4 grid gap-3 rounded-xl bg-mist p-3">
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-[220px] flex-1">
                  <label className="field-label" htmlFor={`crew-${job.id}`}>{a.assignCrew}</label>
                  <select id={`crew-${job.id}`} className="select" value={crewId} onChange={(e) => setCrewId(e.target.value)}>
                    <option value="">—</option>
                    {crews.filter((crew) => crew.active).map((crew) => (
                      <option key={crew.id} value={crew.id}>
                        {crew.name} · {crew.member_one} + {crew.member_two}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  className="btn-outline btn-sm"
                  type="button"
                  disabled={busy || !crewId}
                  onClick={async () => {
                    const ok = await patch({ action: 'assign', crewId: Number(crewId) });
                    if (ok) setDone(a.assignedDone);
                  }}
                >
                  <UserPlus aria-hidden="true" className="h-4 w-4" />
                  {a.assign}</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {actions.confirm ? (
                  <button className="btn-primary btn-sm" type="button" disabled={busy} onClick={async () => { if (await patch({ action: 'confirm' })) setDone(a.confirmedDone); }}>
                    {a.confirmJob}
                  </button>
                ) : null}
                {actions.start ? (
                  <button className="btn-primary btn-sm" type="button" disabled={busy} onClick={async () => { if (await patch({ action: 'start' })) setDone(a.startedDone); }}>
                    {a.startJob}
                  </button>
                ) : null}
                {actions.cancel ? (
                  <button className="btn-ghost btn-sm !text-red-700" type="button" disabled={busy} onClick={async () => { if (await patch({ action: 'cancel' })) setDone(a.cancelledDone); }}>
                    {a.cancelJob}
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {canUpload ? (
            <fieldset className="mt-4 grid gap-2 rounded-xl border border-forest-950/10 p-3">
              <legend className="px-1 text-sm font-semibold text-forest-950">
                <Camera aria-hidden="true" className="me-1 inline h-4 w-4" />
                {a.photosTitle} — {a.before} {job.before_count} · {a.after} {job.after_count}
              </legend>
              <p className="text-xs text-ink/55">{a.photosHint}</p>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex overflow-hidden rounded-full border border-forest-200" role="group" aria-label={a.photosTitle}>
                  {(['before', 'after'] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setPhase(option)}
                      aria-pressed={phase === option}
                      className={`min-h-[44px] px-3 text-sm font-semibold ${phase === option ? 'bg-forest text-white' : 'bg-white text-forest'}`}
                    >
                      {option === 'before' ? a.before : a.after}
                    </button>
                  ))}
                </div>
                <input
                  id={`file-${job.id}`}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  capture="environment"
                  className="sr-only"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
                <label htmlFor={`file-${job.id}`} className="btn-outline btn-sm cursor-pointer">
                  {file ? file.name.slice(0, 24) : a.choosePhoto}
                </label>
                <button className="btn-primary btn-sm" type="button" disabled={!file || uploading} onClick={upload}>
                  {uploading ? a.uploading : a.upload}
                </button>
              </div>
            </fieldset>
          ) : null}

          {job.status !== 'completed' && job.status !== 'cancelled' ? (
            <div className="mt-4 grid gap-2">
              <label className="field-label" htmlFor={`note-${job.id}`}>{a.crewNote}</label>
              <textarea
                id={`note-${job.id}`}
                className="textarea"
                value={crewNote}
                onChange={(e) => setCrewNote(e.target.value)}
                placeholder={a.crewNotePlaceholder}
              />
              <div>
                <button
                  className="btn-primary btn-sm"
                  type="button"
                  disabled={busy || crewNote.trim().length < 4 || job.before_count === 0 || job.after_count === 0}
                  onClick={async () => {
                    const ok = await patch({ action: 'complete', crewNote: crewNote.trim() });
                    if (ok) setDone(a.completedDone);
                  }}
                >
                  {a.completeJob}
                </button>
              </div>
              {job.before_count === 0 || job.after_count === 0 ? (
                <p className="text-xs text-amber-800">{a.completeNeedsPhotos}</p>
              ) : null}
            </div>
          ) : null}

          {job.status === 'completed' ? (
            <div className="mt-3 rounded-xl bg-mist p-3 text-sm text-ink/75">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-forest-700">{a.crewNote}</p>
              <p className="mt-0.5">{job.crew_note || '—'}</p>
              <p className="mt-1 text-xs text-ink/50">
                {a.completedAt}: {job.completed_at ? new Date(job.completed_at).toLocaleString(locale) : '—'}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
