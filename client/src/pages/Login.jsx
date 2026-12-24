import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { Button, Field, inputClass } from '../components/ui.jsx';

export default function Login() {
  const { login, error } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    const ok = await login(email, password);
    setBusy(false);
    if (ok) navigate('/board');
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper px-4">
      <div className="ticket-edge w-full max-w-sm rounded-b-lg border border-rule bg-sheet p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded bg-ink text-paper">
            <Ticket size={16} strokeWidth={2.5} />
          </div>
          <span className="font-display text-lg font-bold text-ink">PlacementPal</span>
        </div>
        <h1 className="mb-1 font-display text-xl font-semibold text-ink">Welcome back</h1>
        <p className="mb-5 text-sm text-ink-soft">Sign in to see your placement board.</p>
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Email">
            <input
              type="email"
              required
              className={inputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              required
              className={inputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          {error ? <p className="text-sm text-stamp">{error}</p> : null}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-ink-soft">
          New here?{' '}
          <Link to="/signup" className="font-medium text-ink underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
