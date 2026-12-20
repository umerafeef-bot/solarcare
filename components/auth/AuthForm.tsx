'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { PageHeader } from '@/components/ui/Page';
import { useI18n } from '@/components/providers/LanguageProvider';
import { useAuth } from '@/components/providers/AuthProvider';
import { apiFetch, type FieldErrorMap } from '@/lib/api';

type Mode = 'login' | 'register';

export function AuthForm({ mode }: { mode: Mode }) {
  const { c } = useI18n();
  const copy = c.authPage;
  const { refresh } = useAuth();
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fields, setFields] = useState<FieldErrorMap>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setBanner(null);
    setFields({});
    const payload =
      mode === 'login'
        ? { email: email.trim(), password }
        : { name: name.trim(), phone: phone.trim(), email: email.trim(), password };
    const result = await apiFetch<{ user: { role: 'admin' | 'customer' } }>(`/api/auth/${mode}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!result.ok) {
      setBusy(false);
      if (result.fields) setFields(result.fields);
      const known = result.code in c.errors ? (c.errors as Record<string, string>)[result.code] : null;
      setBanner(known ?? result.error ?? c.errors.GENERIC);
      return;
    }
    await refresh();
    const dest = result.data.user?.role === 'admin' ? '/admin' : '/account';
    router.push(dest);
  };

  const isLogin = mode === 'login';

  return (
    <>
      <PageHeader
        eyebrow={c.nav.account}
        title={isLogin ? copy.loginTitle : copy.registerTitle}
        lead={isLogin ? copy.loginLead : copy.registerLead}
      />
      <section className="section-pad">
        <div className="container-x max-w-xl">
          <form className="card grid gap-4 p-4 sm:p-6" onSubmit={submit} noValidate>
            {banner ? (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800" role="alert">
                {banner}
              </p>
            ) : null}

            {!isLogin ? (
              <div>
                <label className="field-label" htmlFor="a-name">{copy.name}</label>
                <input
                  id="a-name"
                  className="input"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  aria-invalid={fields.name ? 'true' : undefined}
                />
                {fields.name ? <p className="mt-1 text-sm text-red-700">{fields.name}</p> : null}
              </div>
            ) : null}

            {!isLogin ? (
              <div>
                <label className="field-label" htmlFor="a-phone">{copy.phone}</label>
                <input
                  id="a-phone"
                  className="input bdi-ltr"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="03XX XXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  aria-invalid={fields.phone ? 'true' : undefined}
                />
                {fields.phone ? <p className="mt-1 text-sm text-red-700">{fields.phone}</p> : null}
              </div>
            ) : null}

            <div>
              <label className="field-label" htmlFor="a-email">{copy.email}</label>
              <input
                id="a-email"
                className="input"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                aria-invalid={fields.email ? 'true' : undefined}
              />
              {fields.email ? <p className="mt-1 text-sm text-red-700">{fields.email}</p> : null}
            </div>

            <div>
              <label className="field-label" htmlFor="a-password">{copy.password}</label>
              <div className="relative">
                <input
                  id="a-password"
                  className="input pe-12"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={isLogin ? 1 : 8}
                  aria-describedby={!isLogin ? 'h-password' : undefined}
                  aria-invalid={fields.password ? 'true' : undefined}
                />
                <button
                  type="button"
                  className="absolute end-1 top-0 flex h-full w-11 items-center justify-center text-ink/55"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? copy.hidePassword : copy.showPassword}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff aria-hidden="true" className="h-5 w-5" /> : <Eye aria-hidden="true" className="h-5 w-5" />}
                </button>
              </div>
              {fields.password ? (
                <p className="mt-1 text-sm text-red-700">{fields.password}</p>
              ) : !isLogin ? (
                <p id="h-password" className="mt-1 text-xs text-ink/55">{copy.passwordHint}</p>
              ) : null}
            </div>

            <button className="btn-primary" type="submit" disabled={busy}>
              {busy ? (isLogin ? copy.loggingIn : copy.registering) : isLogin ? copy.login : copy.register}
            </button>
          </form>

          <p className="mt-4 text-sm text-ink/65">
            {isLogin ? copy.noAccount : copy.haveAccount}{' '}
            <Link className="font-semibold text-forest underline decoration-mint-400 underline-offset-4" href={isLogin ? '/register' : '/login'}>
              {isLogin ? copy.goRegister : copy.goLogin}
            </Link>
          </p>
          {isLogin ? (
            <p className="mt-2 text-xs text-ink/50">
              {copy.guestBookingHint}{' '}
              <Link className="font-semibold text-forest" href="/admin">
                {copy.adminLink}
              </Link>
            </p>
          ) : null}
          {process.env.NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS === 'true' ? (
            <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-semibold">{copy.demoTitle}</p>
              <p className="mt-1">{copy.demoLine}</p>
              <p className="mt-1 font-semibold">{copy.adminDemoTitle}</p>
              <p>{copy.adminDemoLine}</p>
              <p className="mt-1 text-xs">{copy.adminDemoNote}</p>
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
