'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Trash2 } from 'lucide-react';
import { useI18n } from '@/components/providers/LanguageProvider';
import { apiFetch, type FieldErrorMap } from '@/lib/api';
import { AREA_IDS, ROOF_IDS, type AreaId, type RoofId } from '@/lib/constants';

type SavedAddress = { id: number; label: string; area: string; address: string; roof_type: string; panel_count: number };

export function AddressBook({ addresses, onChanged }: { addresses: SavedAddress[]; onChanged: () => Promise<void> | void }) {
  const { c } = useI18n();
  const copy = c.accountPage.addresses;
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [area, setArea] = useState<AreaId | ''>('');
  const [address, setAddress] = useState('');
  const [roof, setRoof] = useState<RoofId | ''>('');
  const [panelCount, setPanelCount] = useState('10');
  const [fields, setFields] = useState<FieldErrorMap>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next: FieldErrorMap = {};
    if (!label.trim()) next.label = c.fieldErrors.label;
    if (!area) next.area = c.fieldErrors.area;
    if (!roof) next.roof = c.fieldErrors.roof;
    const panels = Number(panelCount);
    if (!Number.isInteger(panels) || panels < 1 || panels > 200) next.panelCount = c.fieldErrors.panelCount;
    setFields(next);
    if (Object.keys(next).length > 0) return;
    setBusy(true);
    setError(null);
    const result = await apiFetch('/api/account/addresses', {
      method: 'POST',
      body: JSON.stringify({ label: label.trim(), area, address: address.trim(), roof, panelCount: panels }),
    });
    setBusy(false);
    if (!result.ok) {
      if (result.fields) setFields(result.fields);
      setError(result.error || c.errors.GENERIC);
      return;
    }
    setOpen(false);
    setLabel('');
    setAddress('');
    setArea('');
    setRoof('');
    await onChanged();
  };

  const remove = async (id: number) => {
    const result = await apiFetch(`/api/account/addresses/${id}`, { method: 'DELETE' });
    if (!result.ok) setError(result.error || c.errors.GENERIC);
    await onChanged();
  };

  return (
    <section aria-labelledby="addresses-heading">
      <h2 className="text-xl sm:text-2xl" id="addresses-heading">
        {copy.title}
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-ink/65">{copy.lead}</p>
      {error ? (
        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
          {error}
        </p>
      ) : null}

      {addresses.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-forest-950/10 bg-mist px-4 py-6 text-center text-sm text-ink/60">
          {copy.empty}
        </p>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {addresses.map((item) => (
            <li key={item.id} className="card p-4">
              <p className="font-semibold text-forest-950">{item.label}</p>
              <p className="mt-0.5 text-sm text-ink/65">
                {(c.labels.areas as Record<string, string>)[item.area]} · {(c.labels.roof as Record<string, string>)[item.roof_type]} · {item.panel_count} {c.common.panels}
              </p>
              {item.address ? <p className="mt-0.5 text-sm text-ink/55">{item.address}</p> : null}
              <div className="mt-2 flex flex-wrap gap-2">
                <Link
                  className="btn-outline btn-sm"
                  href={`/book?area=${item.area}&roof=${item.roof_type}&panels=${item.panel_count}&address=${encodeURIComponent(item.address)}`}
                >
                  {copy.using}
                </Link>
                <button
                  className="btn-ghost btn-sm !text-red-700"
                  type="button"
                  onClick={() => remove(item.id)}
                  aria-label={`${c.common.delete} ${item.label}`}
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                  {c.common.delete}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {!open ? (
        <button className="btn-outline btn-sm mt-3" type="button" onClick={() => setOpen(true)}>
          {copy.add}
        </button>
      ) : (
        <form className="card mt-3 grid gap-3 p-4 sm:grid-cols-2" onSubmit={submit} noValidate>
          <p className="text-sm font-semibold text-forest-950 sm:col-span-2">{copy.addTitle}</p>
          <div>
            <label className="field-label" htmlFor="ad-label">{copy.label}</label>
            <input
              id="ad-label"
              className="input"
              placeholder={copy.labelPlaceholder}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              aria-invalid={fields.label ? 'true' : undefined}
            />
            {fields.label ? <p className="mt-1 text-sm text-red-700">{fields.label}</p> : null}
          </div>
          <div>
            <label className="field-label" htmlFor="ad-area">{copy.area}</label>
            <select
              id="ad-area"
              className="select"
              value={area}
              onChange={(e) => setArea(e.target.value as AreaId)}
              aria-invalid={fields.area ? 'true' : undefined}
            >
              <option value="">—</option>
              {AREA_IDS.map((id) => (
                <option key={id} value={id}>
                  {c.labels.areas[id]}
                </option>
              ))}
            </select>
            {fields.area ? <p className="mt-1 text-sm text-red-700">{fields.area}</p> : null}
          </div>
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="ad-address">{copy.address}</label>
            <input
              id="ad-address"
              className="input"
              placeholder={copy.addressPlaceholder}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="ad-roof">{copy.roof}</label>
            <select
              id="ad-roof"
              className="select"
              value={roof}
              onChange={(e) => setRoof(e.target.value as RoofId)}
              aria-invalid={fields.roof ? 'true' : undefined}
            >
              <option value="">—</option>
              {ROOF_IDS.map((id) => (
                <option key={id} value={id}>
                  {c.labels.roof[id]}
                </option>
              ))}
            </select>
            {fields.roof ? <p className="mt-1 text-sm text-red-700">{fields.roof}</p> : null}
          </div>
          <div>
            <label className="field-label" htmlFor="ad-panels">{copy.panelCount}</label>
            <input
              id="ad-panels"
              className="input"
              type="number"
              inputMode="numeric"
              min={1}
              max={200}
              value={panelCount}
              onChange={(e) => setPanelCount(e.target.value)}
              aria-invalid={fields.panelCount ? 'true' : undefined}
            />
            {fields.panelCount ? <p className="mt-1 text-sm text-red-700">{fields.panelCount}</p> : null}
          </div>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button className="btn-primary btn-sm" type="submit" disabled={busy}>
              {busy ? c.common.sending : copy.add}
            </button>
            <button className="btn-ghost btn-sm" type="button" onClick={() => setOpen(false)}>
              {c.common.cancel}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
