/**
 * AuthLayout - Modern layout for authentication pages
 *
 * Supports both centered card and split-screen layouts
 * for a professional, premium SaaS experience.
 *
 * @validates Requirements 23.1
 */

import brandLogo from '../assets/brand-logo-minimal.png';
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
              <div className="hologram-wrapper">
                <img
                  src={brandLogo}
                  alt="DCMS Logo"
                  className="brand-logo-img"
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
                <div className="hologram-glow"></div>
              </div>
              <div className="hologram-glow"></div>
            </div>
            <h2 className="brand-name">
              {/* DCMS v2 */}
              {/* <span className="text-v2 neon-pulse">V2</span> */}
            </h2>
          </div>

          <div className="modern-auth-showcase">
            <div className="showcase-content">
              <div className="futuristic-badge mb-4">DOT IT Global Business Solutions FZCO</div>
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
              <span className="pulse-dot"></span> DOT IT Cloud Management System (DCMS v2)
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
