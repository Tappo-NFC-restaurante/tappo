import React from 'react';
import { LayoutList, Sparkles } from 'lucide-react';

interface ModeToggleProps {
  mode: 'list' | 'stories';
  onToggle: (mode: 'list' | 'stories') => void;
}

export const ModeToggle: React.FC<ModeToggleProps> = ({ mode, onToggle }) => {
  return (
    <div
      role="group"
      aria-label="Alternar modo de visualização"
      className="glass p-1 rounded-full flex items-center gap-1 shadow-apple-glass"
    >
      <button
        type="button"
        onClick={() => onToggle('list')}
        aria-pressed={mode === 'list'}
        className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all duration-150 ${
          mode === 'list'
            ? 'glass-active shadow-sm'
            : 'text-white/80 hover:text-white'
        }`}
      >
        <LayoutList size={16} />
        <span>Lista</span>
      </button>

      <button
        type="button"
        onClick={() => onToggle('stories')}
        aria-pressed={mode === 'stories'}
        className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all duration-150 ${
          mode === 'stories'
            ? 'glass-active shadow-sm'
            : 'text-white/80 hover:text-white'
        }`}
      >
        <Sparkles size={16} className={mode === 'stories' ? 'text-black' : 'text-price'} />
        <span>Destaques</span>
      </button>
    </div>
  );
};

export default ModeToggle;
