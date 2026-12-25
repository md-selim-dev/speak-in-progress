/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../lib/theme';

interface ThemeToggleProps {
  className?: string;
  variant?: 'icon' | 'segmented';
}

/**
 * Toggle between Obsidian Dark and Soft Sage Mist themes.
 * Uses a tiny icon-only button in headers/toolbars, or a compact segmented pill in Studio settings.
 */
export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  className = '',
  variant = 'icon',
}) => {
  const { isSageMist, setTheme, toggleTheme } = useTheme();

  if (variant === 'segmented') {
    return (
      <div
        role="group"
        aria-label="Studio appearance theme"
        className={`inline-flex items-center gap-1 p-1 rounded-xl border ${
          isSageMist
            ? 'bg-[#E5EEE9] border-[#10201B]/12'
            : 'bg-stone-950/90 border-white/10'
        } ${className}`}
      >
        <button
          type="button"
          onClick={() => setTheme('obsidian')}
          aria-pressed={!isSageMist}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all duration-200 cursor-pointer whitespace-nowrap ${
            !isSageMist
              ? 'bg-stone-800 text-white shadow-sm border border-white/10'
              : 'text-[#3D584F] hover:text-[#0F1F1A]'
          }`}
        >
          <Moon className="w-3.5 h-3.5" />
          <span>Obsidian</span>
        </button>

        <button
          type="button"
          onClick={() => setTheme('sage-mist')}
          aria-pressed={isSageMist}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all duration-200 cursor-pointer whitespace-nowrap ${
            isSageMist
              ? 'text-white shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
          style={
            isSageMist
              ? {
                  backgroundImage: 'linear-gradient(135deg, #0D8C68 0%, #086349 100%)',
                  boxShadow: '0 4px 12px -4px rgba(11, 128, 95, 0.45)',
                }
              : undefined
          }
        >
          <Sun className="w-3.5 h-3.5" />
          <span>Sage Mist</span>
        </button>
      </div>
    );
  }

  const label = isSageMist ? 'Switch to Obsidian Dark theme' : 'Switch to Soft Sage Mist theme';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={`group inline-flex items-center justify-center w-[36px] h-[36px] rounded-xl border transition-all duration-300 cursor-pointer shrink-0 active:scale-95 ${
        isSageMist
          ? 'text-[#10201B]/85 hover:text-[#0B805F] border-[#10201B]/14 hover:border-[#0B805F]/40 bg-[#FBFEFD]/85 hover:bg-white shadow-[0_2px_8px_-2px_rgba(16,32,27,0.1)]'
          : 'text-stone-300 hover:text-emerald-300 border-white/10 hover:border-emerald-400/35 bg-white/[0.03] hover:bg-white/[0.07]'
      } ${className}`}
    >
      {isSageMist ? (
        <Moon className="w-4 h-4 transition-transform duration-300 group-hover:-rotate-12" />
      ) : (
        <Sun className="w-4 h-4 transition-transform duration-300 group-hover:rotate-45" />
      )}
    </button>
  );
};
