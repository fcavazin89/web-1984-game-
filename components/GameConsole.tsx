
import React, { useState, useRef, useEffect } from 'react';
import { GameLog } from '../types';

interface GameConsoleProps {
  logs: GameLog[];
  onAction: (text: string) => void;
  isLoading: boolean;
}

const GameConsole: React.FC<GameConsoleProps> = ({ logs, onAction, isLoading }) => {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onAction(input);
    setInput('');
  };

  return (
    <div className="flex flex-col h-full bg-black/40 border border-white/5 rounded-lg overflow-hidden backdrop-blur-md">
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-4 terminal-font text-lg md:text-xl custom-scrollbar bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"
      >
        {logs.map((log, i) => (
          <div key={i} className={`flex ${log.role === 'dm' ? 'justify-start' : log.role === 'player' ? 'justify-end' : 'justify-center'}`}>
            <div className={`max-w-[90%] p-4 rounded shadow-2xl transition-all ${
              log.role === 'dm' 
                ? 'bg-amber-950/20 text-amber-100 border-l-4 border-amber-600' 
                : log.role === 'system'
                ? 'bg-amber-900/10 text-amber-500 border border-amber-500/30 text-xs italic w-full text-center'
                : log.role === 'combat'
                ? 'bg-red-950/40 text-red-400 border border-red-500/40 font-mono text-sm w-full whitespace-pre-line'
                : 'bg-cyan-950/20 text-cyan-400 border-r-4 border-cyan-600 text-right'
            }`}>
              { (log.role === 'dm' || log.role === 'player') && (
                <div className={`text-[10px] opacity-60 mb-2 uppercase tracking-tighter font-bold ${log.role === 'dm' ? 'text-amber-500' : 'text-cyan-500'}`}>
                  {log.role === 'dm' ? '>>> MESTRE NARRADOR' : 'AÇÃO DO BUIDLER <<<'}
                </div>
              )}
              <div className="whitespace-pre-wrap leading-relaxed animate-fadeIn crt-text-effect">
                {log.text}
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="text-amber-600 p-4 border-l-2 border-amber-900 animate-pulse text-sm font-bold uppercase tracking-widest">
              Sintonizando Transmissão...
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-4 bg-black/90 border-t border-red-900/30">
        <div className="flex gap-4">
          <span className="text-red-600 font-bold terminal-font text-2xl flex items-center shadow-red-500/50">&gt;</span>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading}
            className="flex-1 bg-transparent border-none text-amber-500 placeholder-red-900/40 outline-none terminal-font text-2xl"
            placeholder="Qual o seu comando?"
            autoFocus
          />
        </div>
      </form>
      
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fadeIn { animation: fadeIn 0.5s ease-out forwards; }
        
        .crt-text-effect {
          position: relative;
          animation: text-glitch 7s linear infinite alternate;
        }

        /* Scanlines overlay */
        .crt-text-effect::after {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          background: repeating-linear-gradient(
            0deg,
            rgba(0, 0, 0, 0.35) 0px,
            rgba(0, 0, 0, 0.35) 1px,
            transparent 1px,
            transparent 3px
          );
          animation: crt-flicker 0.1s infinite;
          opacity: 0.6;
        }

        @keyframes crt-flicker {
          0% { opacity: 0.5; }
          50% { opacity: 0.6; }
          100% { opacity: 0.5; }
        }

        /* Glitch effect on text-shadow */
        @keyframes text-glitch {
            0% { text-shadow: 1px 0 0 #ff0033, -1px 0 0 #00f2ff; }
            24% { text-shadow: 1px 0 0 #ff0033, -1px 0 0 #00f2ff; }
            25% { text-shadow: -1.5px 0 0 #ff0033, 1.5px 0 0 #00f2ff; }
            26% { text-shadow: -1.5px 0 0 #ff0033, 1.5px 0 0 #00f2ff; }
            59% { text-shadow: -1.5px 0 0 #ff0033, 1.5px 0 0 #00f2ff; }
            60% { text-shadow: 2px 1px 0 #ff0033, -2px -1px 0 #00f2ff; }
            61% { text-shadow: 1px 0 0 #ff0033, -1px 0 0 #00f2ff; }
            98% { text-shadow: 1px 0 0 #ff0033, -1px 0 0 #00f2ff; }
            100% { text-shadow: -1px 0 0 #ff0033, 1px 0 0 #00f2ff; }
        }
      `}</style>
    </div>
  );
};

export default GameConsole;
