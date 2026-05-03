
import React, { useState, useMemo } from 'react';
import { DiceType } from '../types';
import { SOUNDS } from '../constants';

interface DiceTrayProps {
  onRoll: (value: number, die: DiceType) => void;
  isRolling: boolean;
}

const DICE_TYPES: DiceType[] = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100'];

// Mapeamento de cores baseado na imagem fornecida
const DICE_COLORS: Record<DiceType, { bg: string; text: string; shadow: string }> = {
  'd4': { bg: 'bg-emerald-700', text: 'text-white', shadow: 'shadow-emerald-500/50' },
  'd6': { bg: 'bg-blue-700', text: 'text-white', shadow: 'shadow-blue-500/50' },
  'd8': { bg: 'bg-red-700', text: 'text-white', shadow: 'shadow-red-500/50' },
  'd10': { bg: 'bg-purple-700', text: 'text-white', shadow: 'shadow-purple-500/50' },
  'd12': { bg: 'bg-slate-200', text: 'text-slate-800', shadow: 'shadow-slate-100/50' },
  'd20': { bg: 'bg-zinc-900', text: 'text-amber-400', shadow: 'shadow-zinc-700/50' },
  'd100': { bg: 'bg-amber-600', text: 'text-white', shadow: 'shadow-amber-500/50' },
};

const DiceTray: React.FC<DiceTrayProps> = ({ onRoll, isRolling }) => {
  const [currentDie, setCurrentDie] = useState<DiceType | null>(null);
  const [displayValue, setDisplayValue] = useState<string>('--');
  const [isAnimating, setIsAnimating] = useState(false);

  const rollDice = (die: DiceType) => {
    if (isRolling || isAnimating) return;
    setIsAnimating(true);
    setCurrentDie(die);
    
    // Play sound initially (rolling)
    const rollSound = new Audio(SOUNDS.roll);
    rollSound.volume = 0.5;
    rollSound.play().catch(() => {});
    
    const max = parseInt(die.slice(1));
    let startTime = Date.now();
    const duration = 1200; // 1.2s total animation

    const animate = () => {
        const now = Date.now();
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Easing function for slowdown (ease-out-cubic)
        // 1 - pow(1 - x, 3)
        const easeOut = 1 - Math.pow(1 - progress, 3);
        
        // Change value randomly during animation
        setDisplayValue(String(Math.floor(Math.random() * max) + 1));

        if (progress < 1) {
            // Speed control: timeout increases as progress increases
            // Slow at end, fast at start
            const nextDelay = 50 + (progress * 150);
            setTimeout(() => requestAnimationFrame(animate), nextDelay);
        } else {
            // End of animation
            const finalValue = Math.floor(Math.random() * max) + 1;
            setDisplayValue(String(finalValue));
            
            // Impact sound with reverb effect simulation
            const thudSound = new Audio(SOUNDS.thud);
            thudSound.volume = 0.8;
            thudSound.play().catch(() => {});
            
            onRoll(finalValue, die);
            setTimeout(() => setIsAnimating(false), 200);
        }
    };
    
    requestAnimationFrame(animate);
  };

  const activeDieColor = currentDie ? DICE_COLORS[currentDie] : null;

  return (
    <div className="flex flex-col items-center gap-3 p-4 bg-[#0a0505] border-2 border-red-950/40 rounded-xl shadow-2xl">
      
      {/* Stone Castle Dice Tray Container */}
      <div className="w-full h-44 bg-[#1c1c1c] flex flex-col items-center justify-center rounded-2xl border-[10px] border-[#3a3a3a] shadow-[inset_0_0_30px_rgba(0,0,0,1),0_8px_25px_rgba(0,0,0,0.7)] mb-2 relative overflow-hidden group">
        
        {/* Stone Texture Layers */}
        <div className="absolute inset-0 bg-[#1a1a1a] opacity-90" />
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/rocky-wall.png')] opacity-30 mix-blend-overlay" />
        
        {/* Ancient Moss hint */}
        <div className="absolute bottom-[-10px] left-[-10px] w-24 h-24 bg-green-950/20 blur-2xl rounded-full" />
        
        {/* Visual Dice Representation */}
        <div className="relative z-10 flex flex-col items-center justify-center h-full w-full">
          {currentDie ? (
            <div 
              className={`
                relative w-20 h-20 flex items-center justify-center 
                ${activeDieColor?.bg} ${activeDieColor?.text}
                rounded-lg shadow-2xl border-2 border-white/20
                ${isAnimating ? 'animate-tumbling' : 'animate-landed'}
                transition-all duration-300
              `}
              style={{
                clipPath: currentDie === 'd4' ? 'polygon(50% 0%, 0% 100%, 100% 100%)' : 
                          currentDie === 'd20' || currentDie === 'd12' ? 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' : 
                          currentDie === 'd8' ? 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' :
                          'none' // d6 is square, d10/d100 can be custom or default
              }}
            >
              {/* Marble/Pearl Effect Overlay */}
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/pinstriped-suit.png')] opacity-20 mix-blend-overlay" />
              <div className="absolute inset-0 bg-gradient-to-tr from-white/10 via-transparent to-black/20" />
              <div className="absolute top-1 left-1 w-4 h-4 bg-white/30 rounded-full blur-sm" />
              
              <span className={`text-4xl font-bold terminal-font ${isAnimating ? 'opacity-40 blur-[1px]' : 'opacity-100'} transition-opacity`}>
                {displayValue}
              </span>
            </div>
          ) : (
            <span className="text-red-900/40 terminal-font text-xl uppercase tracking-widest animate-pulse">
              Aguardando Comando
            </span>
          )}
          
          {currentDie && !isAnimating && (
            <div className="absolute bottom-2 text-[10px] text-white/30 terminal-font uppercase tracking-widest font-bold">
              Matrix_{currentDie.toUpperCase()}
            </div>
          )}
        </div>

        {/* CRT Scanline overlay on stone */}
        <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(0,0,0,0.1)_2px,rgba(0,0,0,0.1)_4px)] pointer-events-none opacity-40" />
      </div>
      
      {/* Control Buttons - Normal Stranger Things Palette */}
      <div className="grid grid-cols-4 gap-2 w-full">
        {DICE_TYPES.map((die) => (
          <button
            key={die}
            onClick={() => rollDice(die)}
            disabled={isAnimating || isRolling}
            className={`
              px-1 py-3 bg-red-950/40 text-red-500 font-bold rounded shadow-md transition-all terminal-font tracking-widest text-[11px]
              border-2 border-red-900/30
              hover:bg-red-700 hover:text-white hover:border-red-500 hover:shadow-[0_0_15px_rgba(255,0,0,0.5)]
              active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed
              flex items-center justify-center
              ${die === 'd100' ? 'col-span-2' : ''}
            `}
          >
            {die.toUpperCase()}
          </button>
        ))}
      </div>
      
      <div className="text-[8px] text-red-950 font-bold uppercase tracking-[0.4em] opacity-40 mt-1">
        Protocol_V6_Dice_Engine
      </div>

      <style>{`
        @keyframes tumbling {
          0% { transform: rotate(0deg) scale(0.8) translateY(0); }
          25% { transform: rotate(90deg) scale(1.1) translateY(-10px); }
          50% { transform: rotate(180deg) scale(0.9) translateY(0); }
          75% { transform: rotate(270deg) scale(1.1) translateY(-5px); }
          100% { transform: rotate(360deg) scale(1) translateY(0); }
        }
        .animate-tumbling {
          animation: tumbling 0.2s linear infinite;
        }
        @keyframes landed {
          0% { transform: scale(1.1); }
          50% { transform: scale(0.95); }
          100% { transform: scale(1); }
        }
        .animate-landed {
          animation: landed 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default DiceTray;
