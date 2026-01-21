/**
 * LoginPage - OTP-based authentication page
 *
 * Implements passwordless login flow:
 * 1. User selects login method (Email or Phone)
 * 2. User enters email/phone
 * 3. System sends OTP
 * 4. User enters 6-digit OTP
 * 5. System verifies and authenticates
 *
 * @validates Requirements 1.1-1.3
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthLayout } from '@/layouts';
import { useAuth } from '@/contexts/AuthContext';
import './auth-pages.css';

type LoginStep = 'input' | 'otp';

const OTP_LENGTH = 6;
const OTP_COUNTDOWN_SECONDS = 60; // 60 seconds

export function LoginPage() {
  const navigate = useNavigate();
  const { sendOtp, login, isAuthenticated, isLoading, error, clearError } = useAuth();

  // Form state
  const [step, setStep] = useState<LoginStep>('input');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState<string[]>(new Array(OTP_LENGTH).fill(''));
  const [countdown, setCountdown] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Refs for OTP inputs
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Current input is always email
  const currentInput = email;

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/workspace-select', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  // Countdown timer effect
  useEffect(() => {
    if (countdown <= 0) return;

    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [countdown]);

  // Format countdown display
  const formatCountdown = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Validate email
  const validateEmail = (value: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(value);
  };

  // Handle send OTP
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    // Validate email (required)
    if (!email.trim()) {
      setLocalError('Please enter your email address');
      return;
    }
    if (!validateEmail(email)) {
      setLocalError('Please enter a valid email address');
      return;
    }

    setIsSubmitting(true);
    try {
      // Send OTP to email
      await sendOtp(email);
      setStep('otp');
      setCountdown(OTP_COUNTDOWN_SECONDS);
      // Focus first OTP input after transition
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 100);
    } catch (err) {
      // Use the error message from the backend if available
      const errorMessage = err instanceof Error ? err.message : 'Failed to send OTP. Please try again.';
      setLocalError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle OTP input change
  const handleOtpChange = useCallback(
    (index: number, value: string) => {
      // Only allow digits
      if (value && !/^\d$/.test(value)) return;

      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);

      // Auto-focus next input
      if (value && index < OTP_LENGTH - 1) {
        otpInputRefs.current[index + 1]?.focus();
      }

      // Auto-submit when all digits entered
      if (value && index === OTP_LENGTH - 1) {
        const fullOtp = newOtp.join('');
        if (fullOtp.length === OTP_LENGTH) {
          handleVerifyOtp(fullOtp);
        }
      }
    },
    [otp]
  );

  // Handle OTP keydown for backspace navigation
  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  // Handle OTP paste
  const handleOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '');
    if (pastedData.length === OTP_LENGTH) {
      const newOtp = pastedData.split('');
      setOtp(newOtp);
      otpInputRefs.current[OTP_LENGTH - 1]?.focus();
      handleVerifyOtp(pastedData);
    }
  };

  // Handle verify OTP
  const handleVerifyOtp = async (otpValue?: string) => {
    const otpToVerify = otpValue || otp.join('');

    if (otpToVerify.length !== OTP_LENGTH) {
      setLocalError('Please enter the complete 6-digit OTP');
      return;
    }

    setLocalError(null);
    clearError();
    setIsSubmitting(true);

    try {
      await login(currentInput, otpToVerify);
      // Navigation handled by useEffect when isAuthenticated changes
    } catch {
      setLocalError('Invalid OTP. Please try again.');
      setOtp(new Array(OTP_LENGTH).fill(''));
      otpInputRefs.current[0]?.focus();
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle resend OTP
  const handleResendOtp = async () => {
    if (countdown > 0) return;

    setLocalError(null);
    clearError();
    setIsSubmitting(true);

    try {
      await sendOtp(currentInput);
      setCountdown(OTP_COUNTDOWN_SECONDS);
      setOtp(new Array(OTP_LENGTH).fill(''));
      otpInputRefs.current[0]?.focus();
    } catch {
      setLocalError('Failed to resend OTP. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle back to input step
  const handleBackToInput = () => {
    setStep('input');
    setOtp(new Array(OTP_LENGTH).fill(''));
    setCountdown(0);
    setLocalError(null);
    clearError();
  };

  const displayError = localError || error;

  if (isLoading && !isSubmitting) {
    return (
      <AuthLayout title="Loading..." subtitle="Please wait" variant="modern">
        <div className="auth-loading">
          <div className="spinner" />
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={step === 'input' ? 'Welcome Back' : 'Enter OTP'}
      subtitle={
        step === 'input'
          ? 'Sign in to your account'
          : `We sent a code to ${currentInput}`
      }
      variant="modern"
    >
      {step === 'input' ? (
        <form onSubmit={handleSendOtp} className="auth-form">
          {/* Name Input (Optional) */}
          <div className="form-group">
            <label htmlFor="name" className="form-label">
              Name
            </label>
            <input
              id="name"
              type="text"
              className="form-control"
              placeholder="Enter your name (optional)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isSubmitting}
              autoComplete="name"
            />
          </div>

          {/* Email Input (Required) */}
          <div className="form-group">
            <label htmlFor="email" className="form-label">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              className={`form-control ${displayError ? 'is-invalid' : ''}`}
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              autoFocus
              autoComplete="email"
              required
            />
            {displayError && (
              <div className="invalid-feedback">{displayError}</div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary w-100 mt-3"
            disabled={isSubmitting || !email.trim()}
          >
            {isSubmitting ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" />
                Sending OTP...
              </>
            ) : (
              'Continue'
            )}
          </button>
        </form>
      ) : (
        <div className="auth-form">
          <div className="form-group">
            <label className="form-label">Enter 6-digit code</label>
            <div className="otp-inputs" onPaste={handleOtpPaste}>
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    otpInputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  className={`otp-input ${displayError ? 'is-invalid' : ''}`}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(index, e)}
                  disabled={isSubmitting}
                  autoFocus={index === 0}
                />
              ))}
            </div>
            {displayError && (
              <div className="invalid-feedback d-block text-center mt-2">
                {displayError}
              </div>
            )}
          </div>

          <div className="otp-countdown text-center mb-3">
            {countdown > 0 ? (
              <span className="text-muted">
                Code expires in {formatCountdown(countdown)}
              </span>
            ) : (
              <button
                type="button"
                className="btn btn-link p-0"
                onClick={handleResendOtp}
                disabled={isSubmitting}
              >
                Resend OTP
              </button>
            )}
          </div>

          <button
            type="button"
            className="btn btn-primary w-100 mb-3"
            onClick={() => handleVerifyOtp()}
            disabled={isSubmitting || otp.join('').length !== OTP_LENGTH}
          >
            {isSubmitting ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" />
                Verifying...
              </>
            ) : (
              'VERIFY OTP'
            )}
          </button>

          <button
            type="button"
            className="btn btn-outline-secondary w-100"
            onClick={handleBackToInput}
            disabled={isSubmitting}
          >
            BACK
          </button>
        </div>
      )}
    </AuthLayout>
  );
}

export default LoginPage;
