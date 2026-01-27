/**
 * LoginPage - OTP-based authentication page
 *
 * Implements passwordless login flow:
 * 1. User enters email
 * 2. Backend generates OTP
 * 3. Frontend sends OTP via EmailJS
 * 4. User verifies OTP
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthLayout } from '@/layouts';
import { useAuth } from '@/contexts/AuthContext';
// import { sendOtpEmail } from '@/utils/email';
import './auth-pages.css';
// import authApi from '@/api/auth.api';

type LoginStep = 'input' | 'otp';

const OTP_LENGTH = 6;
const OTP_COUNTDOWN_SECONDS = 60;

export function LoginPage() {
  const navigate = useNavigate();
  const { sendOtp, login, isAuthenticated, isLoading, error, clearError } =
    useAuth();

  const [step, setStep] = useState<LoginStep>('input');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState<string[]>(new Array(OTP_LENGTH).fill(''));
  const [countdown, setCountdown] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const currentInput = email;

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/workspace-select', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const validateEmail = (value: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(value);
  };

  // ===============================
  // SEND OTP (Backend + EmailJS)
  // ===============================
const handleSendOtp = async (e: React.FormEvent) => {
  e.preventDefault();
  setLocalError(null);
  clearError();

  if (!email.trim()) {
    setLocalError("Please enter your email");
    return;
  }

  if (!validateEmail(email)) {
    setLocalError("Please enter a valid email address");
    return;
  }

  setIsSubmitting(true);

  try {
    await sendOtp(email); // 🔥 ONLY backend

    setStep("otp");
    setCountdown(OTP_COUNTDOWN_SECONDS);

    setTimeout(() => {
      otpInputRefs.current[0]?.focus();
    }, 100);
  } catch (err: any) {
    setLocalError(err?.message || "Failed to send OTP");
  } finally {
    setIsSubmitting(false);
  }
};




// ===============================
// OTP CHANGE (Frontend)
// ===============================
  const handleOtpChange = useCallback(
    (index: number, value: string) => {
      if (value && !/^\d$/.test(value)) return;

      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);

      if (value && index < OTP_LENGTH - 1) {
        otpInputRefs.current[index + 1]?.focus();
      }

      if (value && index === OTP_LENGTH - 1) {
        const fullOtp = newOtp.join('');
        if (fullOtp.length === OTP_LENGTH) {
          handleVerifyOtp(fullOtp);
        }
      }
    },
    [otp]
  );

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '');
    if (pastedData.length === OTP_LENGTH) {
      const newOtp = pastedData.split('');
      setOtp(newOtp);
      handleVerifyOtp(pastedData);
    }
  };

  // ===============================
  // VERIFY OTP (Backend)
  // ===============================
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
    } catch {
      setLocalError('Invalid OTP. Please try again.');
      setOtp(new Array(OTP_LENGTH).fill(''));
      otpInputRefs.current[0]?.focus();
    } finally {
      setIsSubmitting(false);
    }
  };

  // ===============================
  // RESEND OTP (FIXED)
  // ===============================
  const handleResendOtp = async () => {
  if (countdown > 0) return;

  setLocalError(null);
  clearError();
  setIsSubmitting(true);

  try {
    // 🔐 Backend again handles OTP + email
    await sendOtp(currentInput);

    setCountdown(OTP_COUNTDOWN_SECONDS);
    setOtp(new Array(OTP_LENGTH).fill(""));
    otpInputRefs.current[0]?.focus();
  } catch {
    setLocalError("Failed to resend OTP. Please try again.");
  } finally {
    setIsSubmitting(false);
  }
};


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
          <div className="form-group">
            <label className="form-label">Name</label>
            <input
              className="form-control"
              placeholder="Enter your name (optional)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className={`form-control ${displayError ? 'is-invalid' : ''}`}
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              required
            />
            {displayError && (
              <div className="invalid-feedback">{displayError}</div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary w-100 mt-3"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Sending OTP...' : 'Continue'}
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
                Code expires in {countdown}s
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
            {isSubmitting ? 'Verifying...' : 'VERIFY OTP'}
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
