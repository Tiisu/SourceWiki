import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { useAuth } from '../lib/auth-context';
import { COUNTRIES } from '../lib/mock-data';
import { FlagIcon } from '../components/FlagIcon';
import { toast } from 'sonner';
import { ArrowRight, BookOpen, Globe2, Loader2 } from 'lucide-react';
import './AuthPage.css';

const WIKIMEDIA_ERRORS: Record<string, string> = {
  access_denied: 'You cancelled the Wikimedia login.',
  invalid_state: 'The login could not be verified. Please try again.',
  token_exchange_failed: 'Wikimedia did not accept the login. Please try again.',
  profile_failed: 'Could not read your Wikimedia profile. Please try again.',
  account_inactive: 'This account is deactivated.',
  server_error: 'Something went wrong on our side. Please try again.',
};

/**
 * Determine where to redirect a user after login based on their role and referrer.
 * 
 * Priority:
 * 1. Redirect URL from query params (if user was sent to login from another page)
 * 2. /admin for verifiers and admins
 * 3. / (home) for contributors
 */
const getRedirectPath = (role: string, redirectParam: string | null): string => {
  // If there's a redirect param, use that (user came from a protected page)
  if (redirectParam && redirectParam !== '/auth') {
    return redirectParam;
  }

  // Verifiers and admins go to admin dashboard
  if (role === 'verifier' || role === 'admin') {
    return '/admin';
  }

  // Contributors go to home
  return '/';
};

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, loading: authLoading, login, register, updateUser, loginWithWikimedia } = useAuth();
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>(() => searchParams.get('mode') === 'login' ? 'login' : 'register');
  const requestedMode = searchParams.get('mode');
  
  // Redirect parameter (where the user should go after login)
  const redirectParam = searchParams.get('redirect');

  // What the backend tells us after the Wikimedia round trip (?wikimedia=success or error)
  const wikimediaStatus = searchParams.get('wikimedia');
  const wikimediaReason = searchParams.get('reason');

  // Country picker shown to new Wikimedia users
  const [wikimediaCountry, setWikimediaCountry] = useState('');
  const [savingCountry, setSavingCountry] = useState(false);

  // Login form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [registerUsername, setRegisterUsername] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerCountry, setRegisterCountry] = useState('');

  useEffect(() => {
    if (requestedMode === 'login' || requestedMode === 'register') {
      setMode(requestedMode);
    }
  }, [requestedMode]);

  // Wikimedia login failed: show the reason, then clean the URL
  useEffect(() => {
    if (wikimediaStatus !== 'error') return;
    toast.error(WIKIMEDIA_ERRORS[wikimediaReason || ''] || 'Wikimedia login failed.');
    setSearchParams({}, { replace: true });
  }, [wikimediaStatus, wikimediaReason, setSearchParams]);

  // Wikimedia login succeeded: once the user is loaded and has a country, go to the app
  useEffect(() => {
    if (wikimediaStatus !== 'success' || authLoading) return;

    if (!user) {
      toast.error('Could not complete the Wikimedia login. Please try again.');
      setSearchParams({}, { replace: true });
      return;
    }

    if (user.country) {
      toast.success('Logged in with Wikimedia');
      const redirectPath = getRedirectPath(user.role, redirectParam);
      navigate(redirectPath, { replace: true });
    }
  }, [wikimediaStatus, authLoading, user, redirectParam, navigate, setSearchParams]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { success, user: loggedInUser } = await login(loginUsername, loginPassword);
      if (success && loggedInUser) {
        const redirectPath = getRedirectPath(loggedInUser.role, redirectParam);
        navigate(redirectPath);
      }
    } catch (error) {
      // Error already handled in auth context
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!registerCountry) {
      toast.error('Please select a country');
      return;
    }

    setLoading(true);

    try {
      const { success, user: registeredUser } = await register(registerUsername, registerEmail, registerPassword, registerCountry);
      if (success && registeredUser) {
        // New registrations are contributors by default, so redirect to home
        // But still respect the redirect param if present
        const redirectPath = getRedirectPath(registeredUser.role, redirectParam);
        navigate(redirectPath);
      }
    } catch (error) {
      // Error already handled in auth context
    } finally {
      setLoading(false);
    }
  };

  const handleSaveWikimediaCountry = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!wikimediaCountry) {
      toast.error('Please select a country');
      return;
    }

    setSavingCountry(true);
    try {
      // On success the user gets a country, and the effect above redirects to the app
      await updateUser({ country: wikimediaCountry });
    } finally {
      setSavingCountry(false);
    }
  };

  // Returning from Wikimedia: still loading the user
  if (wikimediaStatus === 'success' && authLoading) {
    return (
      <main className="auth-page auth-loading">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Finishing your Wikimedia login...
        </div>
      </main>
    );
  }

  // First Wikimedia login: pick a country before entering the app
  if (wikimediaStatus === 'success' && user && !user.country) {
    return (
      <main className="auth-page">
        <div className="auth-onboarding-wrap">
          <Card className="auth-onboarding-card">
            <CardHeader>
              <CardTitle>One more step</CardTitle>
              <CardDescription>
                You are signed in as {user.wikimediaUsername || user.username}. Choose your country to continue.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveWikimediaCountry} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="wikimedia-country">Country</Label>
                  <Select value={wikimediaCountry} onValueChange={setWikimediaCountry}>
                    <SelectTrigger id="wikimedia-country">
                      <SelectValue placeholder="Select your country" />
                    </SelectTrigger>
                    <SelectContent>
                      {COUNTRIES.map((country) => (
                        <SelectItem key={country.code} value={country.code}>
                          <div className="flex items-center gap-2">
                            <FlagIcon countryCode={country.code} countryName={country.name} size="sm" />
                            <span>{country.name}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button type="submit" className="w-full" disabled={savingCountry}>
                  {savingCountry ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Continue'
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-brand-mark"><BookOpen size={21} /></div>
        <h1 id="auth-title">{mode === 'register' ? 'Create Account' : 'Welcome Back'}</h1>
        <p className="auth-intro">{mode === 'register' ? 'Join the Wikipedia source verification community' : 'Sign in to continue to SourceWiki'}</p>
        <button type="button" className="auth-wikimedia" onClick={loginWithWikimedia} disabled={loading}><Globe2 size={15} /> Continue with Wikimedia</button>
        <p className="auth-wikimedia-note">Use your Wikipedia / Wikimedia account. No new password needed.</p>
        <div className="auth-divider"><span>or use a SourceWiki account</span></div>

        {mode === 'register' ? (
          <form onSubmit={handleRegister} className="auth-form">
            <div className="auth-field"><Label htmlFor="register-username">Username</Label><Input className="auth-input" id="register-username" type="text" placeholder="Choose a username" value={registerUsername} onChange={(e) => setRegisterUsername(e.target.value)} required /></div>
            <div className="auth-field"><Label htmlFor="register-email">Email</Label><Input className="auth-input" id="register-email" type="email" placeholder="your.email@example.com" value={registerEmail} onChange={(e) => setRegisterEmail(e.target.value)} required /></div>
            <div className="auth-field"><Label htmlFor="register-country">Country</Label><Select value={registerCountry} onValueChange={setRegisterCountry}><SelectTrigger id="register-country" className="auth-input auth-select-trigger"><SelectValue placeholder="Select your country" /></SelectTrigger><SelectContent>{COUNTRIES.map((country) => <SelectItem key={country.code} value={country.code}><div className="flex items-center gap-2"><FlagIcon countryCode={country.code} countryName={country.name} size="sm" /><span>{country.name}</span></div></SelectItem>)}</SelectContent></Select></div>
            <div className="auth-field"><Label htmlFor="register-password">Password</Label><Input className="auth-input" id="register-password" type="password" placeholder="Create a password" value={registerPassword} onChange={(e) => setRegisterPassword(e.target.value)} required /></div>
            <p className="auth-agreement">By registering, you agree to help maintain Wikipedia's source quality standards.</p>
            <Button type="submit" className="auth-primary" disabled={loading}>{loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Creating account...</> : <>Create Account <ArrowRight size={15} /></>}</Button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="auth-form">
            <div className="auth-field"><Label htmlFor="login-username">Username</Label><Input className="auth-input" id="login-username" type="text" placeholder="Your username" value={loginUsername} onChange={(e) => setLoginUsername(e.target.value)} required /></div>
            <div className="auth-field"><Label htmlFor="login-password">Password</Label><Input className="auth-input" id="login-password" type="password" placeholder="Your password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} required /></div>
            <p className="auth-demo"><strong>Demo accounts:</strong> WikiEditor2024, SourceVerifier, AdminUser</p>
            <Button type="submit" className="auth-primary" disabled={loading}>{loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Logging in...</> : <>Login <ArrowRight size={15} /></>}</Button>
          </form>
        )}

        <p className="auth-switch-copy">{mode === 'register' ? 'Already have an account?' : 'New to SourceWiki?'}<button type="button" onClick={() => {
          const nextMode = mode === 'register' ? 'login' : 'register';
          setMode(nextMode);
          setSearchParams((current) => {
            const next = new URLSearchParams(current);
            next.set('mode', nextMode);
            return next;
          }, { replace: true });
        }}>{mode === 'register' ? 'Login' : 'Create an account'}</button></p>
      </section>
    </main>
  );

};
