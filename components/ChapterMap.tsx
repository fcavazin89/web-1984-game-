
import React from 'react';
import { CHAPTER_6_MAP } from '../constants';

interface ChapterMapProps {
  currentPositionId: string;
}

const ChapterMap: React.FC<ChapterMapProps> = ({ currentPositionId }) => {
  const locations = Object.values(CHAPTER_6_MAP.locations);
  const currentPos = CHAPTER_6_MAP.locations[currentPositionId as keyof typeof CHAPTER_6_MAP.locations];

  return (
    <div className="w-full h-full p-4 flex items-center justify-center bg-black relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/low-contrast-linen.png')] opacity-10"></div>
      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black"></div>

      <div className="w-[800px] h-[600px] relative">
        {/* Camadas de Fundo para Relevo */}
        <div className="absolute w-[400px] h-[300px] bg-red-950/20 rounded-full blur-3xl" style={{ top: '50%', left: '10%' }}></div>
        <div className="absolute w-[300px] h-[400px] bg-cyan-950/10 rounded-full blur-3xl" style={{ top: '10%', left: '50%' }}></div>
        
        {/* Ilhas de "Terra" com Relevo */}
        <div className="landmass" style={{ clipPath: 'polygon(0% 20%, 30% 0%, 80% 10%, 100% 40%, 85% 90%, 10% 100%)', top: '50%', left: '5%', width: '50%', height: '45%' }}></div>
        <div className="landmass" style={{ clipPath: 'polygon(20% 0%, 90% 15%, 100% 80%, 40% 100%, 0% 90%)', top: '10%', left: '30%', width: '65%', height: '50%' }}></div>
        <div className="landmass" style={{ clipPath: 'polygon(50% 0%, 100% 30%, 80% 100%, 0% 80%)', top: '25%', left: '10%', width: '40%', height: '35%' }}></div>

        {/* Linhas de Conexão */}
        <svg className="absolute inset-0 w-full h-full overflow-visible" style={{ filter: 'drop-shadow(0 0 5px #ff0033)' }}>
          <path d="M 150 500 L 350 380 L 230 230 L 450 120" stroke="#ff0033" strokeWidth="3" fill="none" strokeDasharray="10 5" className="path-animate" />
        </svg>

        {/* Locais no Mapa */}
        {locations.map(loc => (
          <div 
            key={loc.id}
            className="absolute transform -translate-x-1/2 -translate-y-1/2 group"
            style={{ top: loc.top, left: loc.left }}
          >
            <div className={`w-8 h-8 rounded-full border-2 transition-all duration-500 ${currentPositionId === loc.id ? 'bg-amber-400 border-white scale-150 shadow-[0_0_25px_rgba(255,255,255,0.7)]' : 'bg-red-900 border-red-500 animate-pulse-location'} flex items-center justify-center`}>
              {currentPositionId === loc.id && <div className="w-3 h-3 bg-white rounded-full animate-pulse"></div>}
            </div>
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-max px-3 py-1 bg-black/80 text-white text-xs rounded-md opacity-70 group-hover:opacity-100 group-hover:scale-110 transition-all whitespace-nowrap terminal-font origin-bottom">
              {loc.name}
            </div>
          </div>
        ))}
        
        {/* Token do Jogador */}
        <div 
            className="absolute w-12 h-12 transition-all duration-1000 ease-in-out"
            style={{ top: `calc(${currentPos.top} - 24px)`, left: `calc(${currentPos.left} - 24px)` }}
        >
            <div className="w-full h-full bg-cyan-400 rounded-full border-4 border-white shadow-[0_0_20px_#00f2ff] flex items-center justify-center text-black font-bold text-lg terminal-font animate-bounce">
                P
            </div>
        </div>

      </div>
      <style>{`
        .landmass {
            position: absolute;
            background-color: #1a0a0a;
            border: 2px solid #ff003344;
            filter: drop-shadow(5px 10px 15px rgba(0,0,0,0.7));
        }
        .landmass::before {
            content: '';
            position: absolute;
            inset: 0;
            background: url('https://www.transparenttextures.com/patterns/rocky-wall.png');
            opacity: 0.2;
            mix-blend-mode: overlay;
        }
        .path-animate {
            stroke-dashoffset: 1000;
            animation: dash-flow 20s linear infinite;
        }
        @keyframes dash-flow {
            to {
                stroke-dashoffset: 0;
            }
        }
        @keyframes pulse-location {
            0%, 100% { box-shadow: 0 0 10px rgba(255, 0, 51, 0.5); }
            50% { box-shadow: 0 0 20px rgba(255, 0, 51, 1); }
        }
        .animate-pulse-location {
            animation: pulse-location 2.5s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      `}</style>
    </div>
  );
};

export default ChapterMap;
