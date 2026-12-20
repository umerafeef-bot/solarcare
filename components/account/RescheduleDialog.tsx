'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { SlotPicker } from '@/components/book/SlotPicker';
import { useI18n } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';
import type { SlotId } from '@/lib/constants';

export function RescheduleDialog({
  bookingId,
  onClose,
  onDone,
}: {
  bookingId: number;
  onClose: () => void;
  onDone: () => Promise<void> | void;
}) {
  const { c } = useI18n();
  const copy = c.accountPage.reschedule;
  const [value, setValue] = useState<{ date: string; slot: SlotId | '' }>({ date: '', slot: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!value.date || !value.slot) return;
    setBusy(true);
    setError(null);
    const result = await apiFetch(`/api/bookings/${bookingId}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({ preferredDate: value.date, timeSlot: value.slot }),
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.code === 'SLOT_TAKEN' ? c.errors.SLOT_TAKEN : result.error || c.errors.GENERIC);
      return;
    }
    await onDone();
  };

  return (
    <Modal title={copy.title} onClose={onClose}>
      <p className="text-sm leading-relaxed text-ink/65">{copy.lead}</p>
      {error ? (
        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
          {error}
        </p>
      ) : null}
      <div className="mt-4">
        <SlotPicker value={value} onChange={setValue} excludeId={bookingId} />
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <button className="btn-primary" type="button" onClick={submit} disabled={busy || !value.slot}>
          {busy ? c.common.sending : copy.confirm}
        </button>
        <button className="btn-ghost" type="button" onClick={onClose}>
          {c.common.cancel}
        </button>
      </div>
    </Modal>
  );
}
