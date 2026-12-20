'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useI18n } from '@/components/providers/LanguageProvider';
import { apiFetch, type FieldErrorMap } from '@/lib/api';

export function ReviewDialog({
  bookingId,
  onClose,
  onDone,
}: {
  bookingId: number;
  onClose: () => void;
  onDone: () => Promise<void> | void;
}) {
  const { c } = useI18n();
  const copy = c.accountPage.review;
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [fields, setFields] = useState<FieldErrorMap>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const next: FieldErrorMap = {};
    if (!rating) next.rating = c.fieldErrors.rating;
    if (body.trim().length < 5) next.body = c.fieldErrors.body;
    setFields(next);
    if (Object.keys(next).length > 0) return;
    setBusy(true);
    setError(null);
    const result = await apiFetch('/api/reviews', {
      method: 'POST',
      body: JSON.stringify({ bookingId, rating, body: body.trim() }),
    });
    setBusy(false);
    if (!result.ok) {
      if (result.fields) setFields(result.fields);
      const known = result.code in c.errors ? (c.errors as Record<string, string>)[result.code] : null;
      setError(known ?? result.error ?? c.errors.GENERIC);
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
      <fieldset className="mt-4">
        <legend className="field-label">{copy.rating}</legend>
        <div className="flex gap-1" role="radiogroup" aria-label={copy.rating}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={copy.ratingValue.replace('{n}', String(n))}
              onClick={() => setRating(n)}
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-mist"
            >
              <Star
                aria-hidden="true"
                className={n <= rating ? 'h-6 w-6 fill-mint-500 text-mint-500' : 'h-6 w-6 text-ink/30'}
              />
            </button>
          ))}
        </div>
        {fields.rating ? <p className="mt-1 text-sm text-red-700">{fields.rating}</p> : null}
      </fieldset>
      <div className="mt-3">
        <label className="field-label" htmlFor="rv-body">{copy.body}</label>
        <textarea
          id="rv-body"
          className="textarea"
          placeholder={copy.bodyPlaceholder}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          aria-invalid={fields.body ? 'true' : undefined}
        />
        {fields.body ? <p className="mt-1 text-sm text-red-700">{fields.body}</p> : null}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn-primary" type="button" onClick={submit} disabled={busy}>
          {busy ? c.common.sending : copy.submit}
        </button>
        <button className="btn-ghost" type="button" onClick={onClose}>
          {c.common.cancel}
        </button>
      </div>
    </Modal>
  );
}
