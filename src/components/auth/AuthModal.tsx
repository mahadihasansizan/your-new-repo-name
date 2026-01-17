'use client';

import { FormEvent, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';
import { deferStateUpdate } from '@/lib/utils';
import { sendOtp } from '@/services/auth';
import { ArrowLeft } from 'lucide-react';

interface AuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: 'login' | 'signup';
}

const AuthModal = ({ open, onOpenChange, defaultTab = 'login' }: AuthModalProps) => {
  const router = useRouter();
  const { loginWithPhone, verifyOtp, signupWithPhone, isAuthenticated, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>(defaultTab);

  // Login form state
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginOtp, setLoginOtp] = useState('');
  const [loginMethod, setLoginMethod] = useState<'password' | 'otp' | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [loginStep, setLoginStep] = useState<1 | 2>(1);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [otpRetryCount, setOtpRetryCount] = useState(0);

  // Signup form state
  const [signupForm, setSignupForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    password: '',
  });
  const [signupError, setSignupError] = useState<string | null>(null);

  // Reset forms when modal opens/closes
  useEffect(() => {
    if (!open) return;
    deferStateUpdate(() => {
      setActiveTab(defaultTab);
      setLoginError(null);
      setSignupError(null);
      setLoginPhone('');
      setLoginPassword('');
      setLoginOtp('');
      setLoginMethod(null);
      setLoginStep(1);
      setOtpSent(false);
      setOtpRetryCount(0);
      setSignupForm({
        firstName: '',
        lastName: '',
        phone: '',
        email: '',
        password: '',
      });
    });
  }, [open, defaultTab]);

  // Close modal when authenticated (but don't redirect - stay on current page)
  useEffect(() => {
    if (isAuthenticated && open) {
      onOpenChange(false);
      // Don't redirect - let user stay on current page (e.g., checkout page)
    }
  }, [isAuthenticated, open, onOpenChange]);

  const handleLoginMethodSelect = (method: 'password' | 'otp') => {
    if (!loginPhone.trim()) {
      setLoginError('Please enter your phone number first');
      return;
    }
    setLoginError(null);
    setLoginMethod(method);
    setLoginStep(2);

    // If OTP method selected, send OTP immediately
    if (method === 'otp') {
      handleSendOtp();
    }
  };

  const handleSendOtp = async () => {
    const digitsOnly = loginPhone.replace(/\D/g, '');

    if (digitsOnly.length !== 11) {
      setLoginError('Phone number must be exactly 11 digits');
      return;
    }

    if (otpRetryCount >= 5) {
      setLoginError('Maximum OTP requests reached. Please try again later.');
      return;
    }

    setOtpSending(true);
    setLoginError(null);
    try {
      await sendOtp(digitsOnly);
      setOtpSent(true);
      setOtpRetryCount(prev => prev + 1);
    } catch (err: any) {
      setLoginError(err?.message || 'Failed to send OTP');
    } finally {
      setOtpSending(false);
    }
  };

  const handleLoginBack = () => {
    setLoginStep(1);
    setLoginMethod(null);
    setOtpSent(false);
    setLoginOtp('');
    setLoginPassword('');
    setLoginError(null);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    if (loginStep === 1) {
      // Step 1: Just validate phone number
      if (!loginPhone.trim()) {
        setLoginError('Please enter your phone number');
        return;
      }
      return; // Don't submit on step 1
    }

    // Step 2: Submit login
    try {
      if (loginMethod === 'password') {
        if (!loginPassword) {
          setLoginError('Please enter your password');
          return;
        }
        await loginWithPhone(loginPhone.trim(), loginPassword);
      } else if (loginMethod === 'otp') {
        if (!loginOtp) {
          setLoginError('Please enter the OTP');
          return;
        }
        await verifyOtp(loginPhone.trim(), loginOtp);
      }
      // Navigation handled by useEffect above
    } catch (err: any) {
      setLoginError(err?.message || 'Login failed. Please try again.');
    }
  };

  const handleSignup = async (e: FormEvent) => {
    e.preventDefault();
    setSignupError(null);
    try {
      await signupWithPhone({
        phone: signupForm.phone.trim(),
        password: signupForm.password,
        firstName: signupForm.firstName.trim(),
        lastName: signupForm.lastName.trim(),
        email: signupForm.email.trim() || undefined,
      });
      // Navigation handled by useEffect above
    } catch (err: any) {
      setSignupError(err?.message || 'Signup failed. Please try again.');
    }
  };

  const updateSignupForm = (key: keyof typeof signupForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setSignupForm({ ...signupForm, [key]: e.target.value });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[80%] max-w-[80%] sm:max-w-[600px] rounded-lg">
        {loginStep === 1 && (
          <DialogHeader className="text-left">
            <DialogTitle className="text-left">Welcome</DialogTitle>
            <DialogDescription className="text-left">Login to your account or create a new one</DialogDescription>
          </DialogHeader>
        )}

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'login' | 'signup')} className="mt-4">
          {loginStep === 1 && (
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="signup">Register</TabsTrigger>
            </TabsList>
          )}

          <TabsContent value="login" className="mt-6">
            <form onSubmit={handleLogin} className="space-y-4">
              {/* Step 1: Phone Number + Method Selection */}
              {loginStep === 1 && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="login-phone">Phone Number</Label>
                    <Input
                      id="login-phone"
                      type="tel"
                      placeholder="017XXXXXXXX"
                      value={loginPhone}
                      onChange={(e) => {
                        setLoginPhone(e.target.value);
                        setLoginError(null);
                      }}
                      required
                      autoComplete="tel"
                    />
                  </div>

                  <div className="flex flex-col gap-2 pt-2">
                    <Button
                      type="button"
                      onClick={() => handleLoginMethodSelect('otp')}
                      disabled={!loginPhone.trim()}
                      className="w-full bg-[#111] text-white hover:bg-[#222]"
                    >
                      Login with OTP
                    </Button>
                    <Button
                      type="button"
                      onClick={() => handleLoginMethodSelect('password')}
                      disabled={!loginPhone.trim()}
                      className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                    >
                      Login with Password
                    </Button>
                  </div>
                </>
              )}

              {/* Step 2: OTP or Password Input */}
              {loginStep === 2 && (
                <>
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={handleLoginBack}
                        className="h-8 w-8 rounded-full hover:bg-muted"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </Button>
                      <div className="flex-1">
                        <Label htmlFor="login-phone-display" className="text-xs text-muted-foreground">Phone Number</Label>
                        <div className="font-medium text-sm">{loginPhone}</div>
                      </div>
                    </div>
                  </div>

                  {loginMethod === 'password' ? (
                    <div className="space-y-2">
                      <Label htmlFor="login-password">Password</Label>
                      <Input
                        id="login-password"
                        type="password"
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        required
                        autoComplete="current-password"
                        autoFocus
                      />
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {otpSending ? (
                        <div className="text-center py-4">
                          <p className="text-sm text-muted-foreground">Sending OTP...</p>
                        </div>
                      ) : otpSent ? (
                        <>
                          <div className="flex items-center gap-2 mb-2">
                            <Label htmlFor="login-otp" className="mb-0">Enter OTP</Label>
                            <span className="text-muted-foreground">|</span>
                            <button
                              type="button"
                              onClick={handleSendOtp}
                              disabled={otpSending}
                              className="text-sm font-medium text-primary hover:underline bg-transparent border-none p-0 h-auto cursor-pointer"
                            >
                              {otpSending ? 'Sending...' : 'Resend OTP'}
                            </button>
                          </div>
                          <Input
                            id="login-otp"
                            type="text"
                            placeholder="123456"
                            value={loginOtp}
                            onChange={(e) => setLoginOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            required
                            maxLength={6}
                            autoFocus
                          />
                        </>
                      ) : (
                        <div className="text-center py-4">
                          <p className="text-sm text-muted-foreground">Sending OTP to your phone...</p>
                        </div>
                      )}
                    </div>
                  )}

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading || (loginMethod === 'otp' && (!otpSent || !loginOtp)) || (loginMethod === 'password' && !loginPassword)}
                  >
                    {isLoading ? 'Signing in...' : 'Login'}
                  </Button>
                </>
              )}

              {loginError && <p className="text-sm text-red-600">{loginError}</p>}
            </form>
          </TabsContent>

          <TabsContent value="signup" className="mt-6">
            <form onSubmit={handleSignup} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="signup-name">Full Name</Label>
                <Input
                  id="signup-name"
                  value={`${signupForm.firstName} ${signupForm.lastName}`.trim()}
                  onChange={(e) => {
                    const nameParts = e.target.value.trim().split(' ');
                    setSignupForm({
                      ...signupForm,
                      firstName: nameParts[0] || '',
                      lastName: nameParts.slice(1).join(' ') || '',
                    });
                  }}
                  placeholder="John Doe"
                  required
                  autoComplete="name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="signup-phone">Phone Number</Label>
                <Input
                  id="signup-phone"
                  type="tel"
                  value={signupForm.phone}
                  onChange={updateSignupForm('phone')}
                  placeholder="017XXXXXXXX"
                  required
                  autoComplete="tel"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="signup-email">
                  Email <span className="text-muted-foreground text-xs">(Optional)</span>
                </Label>
                <Input
                  id="signup-email"
                  type="email"
                  value={signupForm.email}
                  onChange={updateSignupForm('email')}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
                <p className="text-xs text-muted-foreground">
                  If not provided, an email will be auto-generated
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="signup-password">Password</Label>
                <Input
                  id="signup-password"
                  type="password"
                  value={signupForm.password}
                  onChange={updateSignupForm('password')}
                  placeholder="••••••••"
                  required
                  autoComplete="new-password"
                />
              </div>

              {signupError && <p className="text-sm text-red-600">{signupError}</p>}

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading || !signupForm.phone.trim() || !signupForm.password || !signupForm.firstName.trim()}
              >
                {isLoading ? 'Creating account...' : 'Create Account'}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default AuthModal;
