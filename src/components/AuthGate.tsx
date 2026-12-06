import { useState, type FormEvent } from 'react';
import { APP_CONFIG } from '../config/appConfig';
import { crmApi, type AuthUser } from '../utils/api';

interface AuthGateProps {
  onAuthenticated: (user: AuthUser) => void;
  initialError?: string;
}

export function AuthGate({ onAuthenticated, initialError = '' }: AuthGateProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { user } = await crmApi.login(email, password);
      onAuthenticated(user);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#fafafa] px-4">
      <form
        onSubmit={(event) => void submit(event)}
        className="w-full max-w-[380px] rounded-[14px] border border-[#ededed] bg-white p-8 shadow-sm"
      >
        <h1 className="text-[22px] font-semibold text-[#171717]">{APP_CONFIG.appName}</h1>
        <p className="mt-1 text-[14px] text-[#737373]">Sign in to your Algeria CRM workspace.</p>
        <label className="mt-6 flex flex-col gap-1.5 text-[13px] font-medium text-[#171717]">
          Email
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-10 rounded-[8px] border border-[#e2e2e2] px-3 text-[14px] outline-none focus:border-[#171717]"
          />
        </label>
        <label className="mt-4 flex flex-col gap-1.5 text-[13px] font-medium text-[#171717]">
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="h-10 rounded-[8px] border border-[#e2e2e2] px-3 text-[14px] outline-none focus:border-[#171717]"
          />
        </label>
        {error && <p role="alert" className="mt-3 text-[13px] text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="btn-accent mt-5 h-10 w-full rounded-[8px] text-[14px] font-medium text-white disabled:opacity-60"
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}
