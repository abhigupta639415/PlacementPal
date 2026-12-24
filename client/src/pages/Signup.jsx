import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { Button, Field, inputClass } from '../components/ui.jsx';

export default function Signup() {
  const { signup, error } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    const ok = await signup(name, email, password);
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
        <h1 className="mb-1 font-display text-xl font-semibold text-ink">Create your account</h1>
        <p className="mb-5 text-sm text-ink-soft">Track this placement season end to end.</p>
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Name">
            <input required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </Field>
          <Field label="Email">
            <input
              type="email"
              required
              className={inputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Password" hint="At least 8 characters.">
            <input
              type="password"
              required
              minLength={8}
              className={inputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          {error ? <p className="text-sm text-stamp">{error}</p> : null}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Creating account…' : 'Create account'}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-ink-soft">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-ink underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
