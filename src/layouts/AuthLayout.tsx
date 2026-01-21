/**
 * AuthLayout - Modern layout for authentication pages
 *
 * Supports both centered card and split-screen layouts
 * for a professional, premium SaaS experience.
 *
 * @validates Requirements 23.1
 */

import React from 'react';
import { ThemeToggle } from '@/components/auth';

interface AuthLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  showLogo?: boolean;
  variant?: 'centered' | 'modern';
}

export function AuthLayout({
  children,
  title,
  subtitle,
  showLogo = true,
  variant = 'centered',
}: AuthLayoutProps) {
  // Modern split-screen layout
  if (variant === 'modern') {
    return (
      <div className="modern-auth-layout ultra-premium">
        {/* Theme Toggle */}
        <ThemeToggle />
        
        {/* Dynamic Background Elements */}
        <div className="aurora-canvas">
          <div className="aurora-blob blob-1"></div>
          <div className="aurora-blob blob-2"></div>
          <div className="aurora-blob blob-3"></div>
          <div className="aurora-blob blob-4"></div>
          <div className="noise-texture"></div>
        </div>

        {/* Left Panel - Immersive Brand Space */}
        <div className="modern-auth-left">
          <div className="modern-auth-brand">
            <div className="hologram-wrapper">
              <svg
                viewBox="0 0 44 44"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="brand-logo-svg"
              >
                <path
                  d="M22 2L39.3205 12V32L22 42L4.67949 32V12L22 2Z"
                  stroke="url(#hologram_grad)"
                  strokeWidth="2"
                  fill="url(#hologram_fill)"
                />
                <path
                  d="M12 18L22 12L32 18V26L22 32L12 26V18Z"
                  fill="white"
                  fillOpacity="0.4"
                />
                <circle cx="22" cy="22" r="4" fill="white" />
                <defs>
                  <linearGradient id="hologram_grad" x1="0" y1="0" x2="44" y2="44">
                    <stop stopColor="#00f2ff" />
                    <stop offset="0.5" stopColor="#7000ff" />
                    <stop offset="1" stopColor="#ff00c8" />
                  </linearGradient>
                  <radialGradient id="hologram_fill" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(22 22) rotate(90) scale(20)">
                    <stop stopColor="#7000ff" stopOpacity="0.1" />
                    <stop offset="1" stopColor="#00f2ff" stopOpacity="0.02" />
                  </radialGradient>
                </defs>
              </svg>
              <div className="hologram-glow"></div>
            </div>
            <h2 className="brand-name">
              DCMS <span className="text-v2 neon-pulse">V2</span>
            </h2>
          </div>
          
          <div className="modern-auth-showcase">
            <div className="showcase-content">
              <div className="futuristic-badge mb-4">Aura OS // 2027</div>
              <h3>Architecture for <br />Infinite Scale.</h3>
              <p>Harness the power of neural-driven cloud management. Seamless, secure, and uniquely yours.</p>
              
              <div className="stat-grid mt-5">
                <div className="stat-item">
                  <span className="label">Uptime</span>
                  <span className="value">99.999%</span>
                </div>
                <div className="stat-item">
                  <span className="label">Latency</span>
                  <span className="value">&lt;2ms</span>
                </div>
              </div>
            </div>
          </div>

          <div className="modern-auth-footer">
            <p className="system-status">
              <span className="pulse-dot"></span> System Operational // Global Nodes Active
            </p>
          </div>
        </div>

        {/* Right Panel - Neo-Glass Auth Form */}
        <div className="modern-auth-right">
          <div className="neo-glass-panel">
            <div className="glass-reflection"></div>
            <div className="modern-auth-container">
              {title && <h1 className="modern-auth-title">{title}</h1>}
              {subtitle && <p className="modern-auth-subtitle">{subtitle}</p>}
              <div className="modern-auth-content">{children}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Default centered layout
  return (
    <div className="auth-layout">
      <div className="auth-card">
        {showLogo && (
          <div className="auth-logo">
            <span className="auth-logo-text">DOT IT</span>
          </div>
        )}

        {title && <h1 className="auth-title">{title}</h1>}

        {subtitle && <p className="auth-subtitle">{subtitle}</p>}

        <div className="auth-content">{children}</div>
      </div>
    </div>
  );
}

export default AuthLayout;
