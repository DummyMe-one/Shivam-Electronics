import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BadgeCheck, LockKeyhole } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Button, Input } from '../components/ui';

export default function Auth() {
  const { user, signIn, signUp, signInWithGoogle, isConfigured } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedReturnTo = searchParams.get('returnTo');
  const returnTo = requestedReturnTo?.startsWith('/') && !requestedReturnTo.startsWith('//') && !requestedReturnTo.includes('\\')
    ? requestedReturnTo
    : '/account';
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (user) return <Navigate to={returnTo} replace />;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (mode === 'sign-up') {
        const result = await signUp(name, email, password);
        if (result.error) setError(result.error);
        else if (result.emailConfirmationRequired) setNotice('Check your email to confirm your new account before signing in.');
        else navigate(returnTo);
      } else {
        const result = await signIn(email, password);
        if (result.error) setError(result.error);
        else navigate(returnTo);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your account request could not be completed.');
    } finally {
      setBusy(false);
    }
  };

  const continueWithGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      const result = await signInWithGoogle();
      if (result.error) setError(result.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in could not be started.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="commerce-page auth-page">
      <div className="auth-page__visual">
        <Link to="/" className="auth-wordmark"><span>S</span> SHIVAM <i /> ELECTRONICS</Link>
        <div className="auth-page__statement">
          <p>GOOD THINGS, WELL CHOSEN</p>
          <h1>A little more<br />personal.</h1>
          <span>Keep track of the things you love and the orders on their way home.</span>
        </div>
        <span className="auth-page__visual-note"><BadgeCheck aria-hidden="true" /> Your account, your way.</span>
      </div>
      <section className="auth-panel" aria-labelledby="auth-title">
        <Link to="/" className="auth-back"><ArrowLeft aria-hidden="true" /> Back to the store</Link>
        <div className="auth-panel__body">
          <p className="commerce-eyebrow">{mode === 'sign-in' ? 'WELCOME BACK' : 'MAKE IT PERSONAL'}</p>
          <h2 id="auth-title">{mode === 'sign-in' ? 'Sign in to your account' : 'Create your account'}</h2>
          <p>{mode === 'sign-in' ? 'Good to see you again. Pick up where you left off.' : 'Save your details and keep your orders close.'}</p>

          {!isConfigured && <div className="auth-feedback is-error" role="alert">Account access is unavailable until Supabase is configured.</div>}
          {error && <div className="auth-feedback is-error" role="alert">{error}</div>}
          {notice && <div className="auth-feedback is-success" role="status">{notice}</div>}
          <form className="auth-form" onSubmit={submit}>
            {mode === 'sign-up' && <Input label="Full name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required />}
            <Input label="Email address" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <Input label="Password" type="password" autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required />
            <Button type="submit" size="lg" loading={busy} disabled={!isConfigured}>
              {mode === 'sign-in' ? 'Sign in' : 'Create account'} <ArrowRight aria-hidden="true" />
            </Button>
          </form>

          <Button type="button" variant="secondary" size="lg" loading={busy} disabled={!isConfigured} onClick={() => void continueWithGoogle()}>
            Continue with Google
          </Button>
          <p className="auth-switch">
            {mode === 'sign-in' ? 'New to Shivam?' : 'Already have an account?'}
            {' '}
            <button type="button" onClick={() => { setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in'); setError(''); setNotice(''); }}>
              {mode === 'sign-in' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
          <p className="auth-switch">Need help accessing your account? <Link to="/contact">Contact our team</Link></p>
          <p className="auth-security"><LockKeyhole aria-hidden="true" /> Your details are protected with secure authentication.</p>
        </div>
      </section>
    </main>
  );
}
