'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';
import { sendOtp } from '@/services/auth';
import Link from 'next/link';

const LoginClient = () => {
  const router = useRouter();
  const { loginWithPhone, verifyOtp, isAuthenticated, isLoading } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [loginMethod, setLoginMethod] = useState<'password' | 'otp' | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/account');
    }
  }, [isAuthenticated, router]);

  const handleMethodSelect = (method: 'password' | 'otp') => {
    if (!phone.trim()) {
      setError('Please enter your phone number first');
      return;
    }
    setError(null);
    setLoginMethod(method);
    setStep(2);
    
    // If OTP method selected, send OTP immediately
    if (method === 'otp') {
      handleSendOtp();
    }
  };

  const handleSendOtp = async () => {
    if (!phone.trim()) {
      setError('Please enter your phone number');
      return;
    }
    setOtpSending(true);
    setError(null);
    try {
      await sendOtp(phone.trim());
      setOtpSent(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to send OTP');
    } finally {
      setOtpSending(false);
    }
  };

  const handleBack = () => {
    setStep(1);
    setLoginMethod(null);
    setOtpSent(false);
    setOtp('');
    setPassword('');
    setError(null);
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    
    if (step === 1) {
      // Step 1: Just validate phone number
      if (!phone.trim()) {
        setError('Please enter your phone number');
        return;
      }
      return; // Don't submit on step 1
    }
    
    // Step 2: Submit login
    try {
      if (loginMethod === 'password') {
        if (!password) {
          setError('Please enter your password');
          return;
        }
        await loginWithPhone(phone.trim(), password);
      } else if (loginMethod === 'otp') {
        if (!otp) {
          setError('Please enter the OTP');
          return;
        }
        await verifyOtp(phone.trim(), otp);
      }
      router.push('/account');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed. Please try again.';
      setError(message);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center px-4 py-4 md:py-10">
      <Card className="w-full max-w-lg shadow-md">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-left">Welcome back</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            {/* Step 1: Phone Number + Method Selection */}
            {step === 1 && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="017XXXXXXXX or +88017XXXXXXX"
                    value={phone}
                    onChange={(event) => {
                      setPhone(event.target.value);
                      setError(null);
                    }}
                    required
                    autoComplete="tel"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleMethodSelect('otp')}
                    disabled={!phone.trim()}
                    className="flex-1"
                  >
                    Login with OTP
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleMethodSelect('password')}
                    disabled={!phone.trim()}
                    className="flex-1"
                  >
                    Login with Password
                  </Button>
                </div>
              </>
            )}

            {/* Step 2: OTP or Password Input */}
            {step === 2 && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="phone-display">Phone Number</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="phone-display"
                      type="tel"
                      value={phone}
                      disabled
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={handleBack}
                      className="text-sm"
                    >
                      Change
                    </Button>
                  </div>
                </div>

                {loginMethod === 'password' ? (
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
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
                        <Label htmlFor="otp">Enter OTP</Label>
                        <Input
                          id="otp"
                          type="text"
                          placeholder="123456"
                          value={otp}
                          onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                          required
                          maxLength={6}
                          autoFocus
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleSendOtp}
                          disabled={otpSending}
                          className="w-full text-sm"
                        >
                          {otpSending ? 'Sending...' : 'Resend OTP'}
                        </Button>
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
                  disabled={isLoading || (loginMethod === 'otp' && (!otpSent || !otp)) || (loginMethod === 'password' && !password)}
                >
                  {isLoading ? 'Signing in...' : 'Login'}
                </Button>
              </>
            )}

            {error && <p className="text-sm text-red-600">{error}</p>}
          </form>
          <p className="mt-6 text-sm text-center text-muted-foreground">
            New here?{' '}
            <Link href="/signup" className="text-primary hover:underline font-medium">
              Create an account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default LoginClient;


