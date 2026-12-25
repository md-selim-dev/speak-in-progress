/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { BrandIdentity } from '../types';
import { LogoMark } from './LogoMark';
import { ThemeToggle } from './ThemeToggle';
import { useTheme } from '../lib/theme';
import { User } from 'firebase/auth';
import { LogOut, Globe, UserCheck } from 'lucide-react';

interface HeaderProps {
  activeBrand: BrandIdentity;
  activeTab: 'identity' | 'tone' | 'channel' | 'teleprompter' | 'export';
  setActiveTab: (tab: 'identity' | 'tone' | 'channel' | 'teleprompter' | 'export') => void;
  onQuickRecord: () => void;
  currentUser?: User | null;
  onSignOut?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeBrand,
  activeTab,
  setActiveTab,
  onQuickRecord,
  currentUser,
  onSignOut,
}) => {
  const { isSageMist } = useTheme();
  const [isScrolled, setIsScrolled] = useState(false);

  const ctaStyle: React.CSSProperties = isSageMist
    ? {
        backgroundImage: 'linear-gradient(135deg, #0D8C68 0%, #086349 100%)',
        color: '#FFFFFF',
        boxShadow: '0 8px 22px -6px rgba(11, 128, 95, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.24)',
      }
    : {
        backgroundColor: activeBrand.colors.accent.hex,
        color: activeBrand.colors.accent.textDark ? '#061210' : '#FFFFFF',
      };

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Animated frosted glass surface (hidden at top, glides in smoothly on scroll) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 border-b backdrop-blur-xl shadow-card-elevated transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity,transform] ${
          isSageMist
            ? 'border-[#10201B]/12 bg-[#E8F0EC]/86'
            : 'border-white/[0.1] bg-stone-950/88'
        } ${isScrolled ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-1.5'}`}
      />
      <div className="relative z-10 max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4 lg:gap-6 px-3.5 sm:px-6 py-3 sm:py-3.5">
        {/* Zone 1: Brand Wordmark */}
        <button
          onClick={() => setActiveTab('identity')}
          className="group flex items-center gap-2 sm:gap-3 text-left transition-transform active:scale-95 min-w-0 cursor-pointer"
        >
          <LogoMark
            brand={activeBrand}
            size="xs"
            layout="icon-only"
            isAnimated={true}
          />
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="text-sm sm:text-base lg:text-lg font-extrabold tracking-tight text-white transition-colors truncate font-brand"
              style={{
                textShadow: isSageMist ? 'none' : `0 0 20px ${activeBrand.colors.accent.hex}33`,
              }}
            >
              Speak in Progress
            </span>
            <span
              className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-white/10 uppercase tracking-widest text-slate-400 bg-white/[0.03] shadow-badge-inset hidden xl:inline shrink-0"
            >
              STUDIO
            </span>
          </div>
        </button>

        {/* Zone 2: Inline nav (lg+: compact labels on laptop, full labels on desktop xl+) */}
        <nav className="hidden lg:flex items-center gap-4 xl:gap-6 text-xs xl:text-sm font-medium text-stone-400 shrink-0">
          {[
            { id: 'teleprompter', short: 'Teleprompter', full: 'Teleprompter Studio' },
            { id: 'identity', short: 'Identity', full: 'Brand Identity' },
            { id: 'tone', short: 'Voice & Tone', full: 'Voice & Tone' },
            { id: 'channel', short: 'Channel', full: 'Banner & Channel' },
            { id: 'export', short: 'Export', full: 'Export Kit' },
          ].map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                className={`relative py-1 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'hover:text-stone-200 text-stone-400'
                }`}
              >
                <span className="xl:hidden">{item.short}</span>
                <span className="hidden xl:inline">{item.full}</span>
                {isActive && (
                  <span
                    className="absolute -bottom-3.5 left-0 right-0 h-[2px] rounded-full transition-all shadow-sm"
                    style={{
                      backgroundColor: isSageMist ? '#0B805F' : activeBrand.colors.accent.hex,
                      boxShadow: `0 0 12px ${isSageMist ? '#0B805F' : activeBrand.colors.accent.hex}`,
                    }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Actions & Quick Record */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Tiny Theme Toggle Icon */}
          <ThemeToggle />

          <button
            onClick={onQuickRecord}
            className="group relative px-2.5 sm:px-4 py-2 text-xs font-bold rounded-xl transition-all duration-300 hover:scale-[1.03] hover:brightness-105 active:scale-95 whitespace-nowrap shrink-0 flex items-center gap-1.5 sm:gap-2 overflow-hidden shadow-modern-glow cursor-pointer"
            style={ctaStyle}
          >
            {/* Shimmer line animation */}
            <span className="absolute inset-0 w-1/2 h-full bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full group-hover:translate-x-[300%] transition-transform duration-1000 ease-in-out pointer-events-none" />

            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-current" />
            </span>
            <span className="relative font-extrabold sm:hidden">Record</span>
            <span className="relative font-extrabold hidden sm:inline">Record Screen</span>
          </button>

          {/* Clean, quiet Sign Out action */}
          {onSignOut && (
            <button
              onClick={onSignOut}
              className="px-2.5 sm:px-3 py-2 text-xs font-semibold text-stone-400 hover:text-white bg-stone-900/90 hover:bg-stone-800 rounded-xl border border-white/10 transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5 text-stone-400 shrink-0" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile & Tablet nav strip (shown below 1024px) */}
      <div
        className={`relative z-10 lg:hidden flex items-center sm:justify-center border-t px-3 sm:px-6 py-2 overflow-x-auto text-xs font-medium text-stone-400 gap-4 sm:gap-7 transition-[background-color,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isScrolled
            ? 'border-white/[0.08] bg-stone-950/90 backdrop-blur-lg'
            : 'border-white/[0.05] bg-transparent'
        }`}
      >
        {[
          { id: 'teleprompter', label: 'Teleprompter' },
          { id: 'identity', label: 'Identity' },
          { id: 'tone', label: 'Voice & Tone' },
          { id: 'channel', label: 'Channel' },
          { id: 'export', label: 'Export Kit' },
        ].map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`whitespace-nowrap shrink-0 py-1 px-2 rounded-lg transition-all cursor-pointer ${
                isActive ? 'font-bold bg-emerald-500/10' : 'hover:text-white'
              }`}
              style={
                isActive
                  ? { color: isSageMist ? '#097154' : activeBrand.colors.accent.hex }
                  : {}
              }
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
};
