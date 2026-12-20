export const CLIENT_ERRORS = {
  network: 'NETWORK',
  generic: 'GENERIC',
} as const;

export type FieldErrorMap = Record<string, string>;

export type ApiFailure = {
  ok: false;
  code: string;
  error: string;
  fields?: FieldErrorMap;
  status: number;
};

export function ok<T extends Record<string, unknown>>(data: T, status = 200) {
  return Response.json({ ok: true, ...data }, { status });
}

export function fail(code: string, error: string, status = 400, fields?: FieldErrorMap) {
  return Response.json({ ok: false, code, error, ...(fields ? { fields } : {}) }, { status });
}

/** Reads a JSON object body without ever throwing. */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Trims, strips control characters and caps length so user text is safe to store and render. */
export function cleanString(value: unknown, max = 500): string {
  if (value === null || value === undefined) return '';
  return String(value)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

export function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; message?: string };
  return e?.code === 'SQLITE_CONSTRAINT_UNIQUE' || /UNIQUE constraint/i.test(e?.message || '');
}

export async function apiFetch<T = Record<string, unknown>>(
  url: string,
  init?: RequestInit,
): Promise<{ ok: true; data: T } | ApiFailure> {
  try {
    const response = await fetch(url, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    });
    let data: Record<string, unknown> = {};
    try {
      data = await response.json();
    } catch {
      /* empty or non-JSON body */
    }
    if (!response.ok || data.ok === false) {
      return {
        ok: false,
        status: response.status,
        code: typeof data.code === 'string' ? data.code : 'GENERIC',
        error: typeof data.error === 'string' ? data.error : 'Request failed',
        fields: (data.fields as FieldErrorMap | undefined) || undefined,
      };
    }
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, status: 0, code: 'NETWORK', error: 'Connection problem. Please try again.' };
  }
}