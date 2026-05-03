
import React, { useState, useEffect, WheelEvent, MouseEvent } from 'react';
import { ChapterConfig, CharacterClass } from '../types';

interface MapBoard3DProps {
  chapter: ChapterConfig;
  currentLocation: string;
  sceneImage: string;
  characterClass: CharacterClass;
  isCritical?: boolean;
}

const MapBoard3D: React.FC<MapBoard3DProps> = ({ chapter, currentLocation, sceneImage, characterClass, isCritical = false }) => {
  const [isGlitching, setIsGlitching] = useState(false);
  const [zoom, setZoom] = useState(85);
  const [rotation, setRotation] = useState({ x: 0, z: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const lastMousePos = React.useRef({ x: 0, y: 0 });

  useEffect(() => {
    // Ajusta a frequência do glitch baseado no estado crítico
    const intervalTime = isCritical ? 500 : 1000;
    const probability = isCritical ? 0.7 : 0.95; // 30% de chance vs 5% de chance

    const glitchInterval = setInterval(() => {
      if (Math.random() > probability) {
        setIsGlitching(true);
        setTimeout(() => setIsGlitching(false), isCritical ? 100 : 200);
      }
    }, intervalTime);
    return () => clearInterval(glitchInterval);
  }, [isCritical]);
  
  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    const newZoom = zoom - e.deltaY * 0.1;
    setZoom(Math.min(Math.max(newZoom, 30), 120));
  };

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    setIsDragging(true);
    lastMousePos.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.style.cursor = 'grabbing';
  };

  const handleMouseUp = (e: MouseEvent<HTMLDivElement>) => {
    setIsDragging(false);
    e.currentTarget.style.cursor = 'grab';
  };
  
  const handleMouseLeave = (e: MouseEvent<HTMLDivElement>) => {
    if (isDragging) {
      setIsDragging(false);
      e.currentTarget.style.cursor = 'grab';
    }
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const deltaX = e.clientX - lastMousePos.current.x;
    const deltaY = e.clientY - lastMousePos.current.y;
    setRotation(prev => {
      const newX = Math.max(0, Math.min(80, prev.x - deltaY * 0.2));
      const newZ = prev.z + deltaX * 0.2;
      return { x: newX, z: newZ };
    });
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const getMiniatureStyle = (charClass: CharacterClass) => {
    switch (charClass) {
      case CharacterClass.VALIDATOR:
        return { body: "w-12 h-16 bg-slate-700 border-2 border-slate-400 rounded-t-lg", head: "w-8 h-8 bg-slate-500 rounded-full top-2", details: "w-full h-8 bg-slate-600 bottom-0" };
      case CharacterClass.DEVELOPER:
        return { body: "w-8 h-20 bg-teal-800 border-2 border-teal-400 rounded-t-full", head: "w-6 h-6 bg-teal-200 rounded-full top-3", details: "w-2 h-12 bg-teal-500 absolute left-0 top-6" };
      case CharacterClass.DEGEN:
        return { body: "w-10 h-16 bg-purple-900 border-2 border-purple-500 rounded-t-md", head: "w-7 h-7 bg-purple-300 rounded-full top-2", details: "absolute w-4 h-4 bg-red-500 -top-1 left-0 transform -rotate-45" };
      case CharacterClass.BARBARIAN:
        return { body: "w-14 h-16 bg-orange-900 border-2 border-orange-600 rounded-t-md", head: "w-8 h-8 bg-orange-300 rounded-full top-1", details: "w-4 h-12 bg-orange-700 absolute -left-1 top-4" };
      case CharacterClass.BARD:
        return { body: "w-10 h-18 bg-indigo-800 border-2 border-indigo-400 rounded-t-lg", head: "w-6 h-6 bg-indigo-200 rounded-full top-2", details: "w-6 h-6 bg-yellow-400 absolute right-0 bottom-2 rounded-full" };
      case CharacterClass.WIZARD:
        return { body: "w-10 h-20 bg-blue-900 border-2 border-blue-400 rounded-t-full", head: "w-6 h-6 bg-blue-200 rounded-full top-4", details: "w-2 h-10 bg-blue-300 absolute right-0 top-8 shadow-[0_0_10px_#fff]" };
      case CharacterClass.ROGUE:
        return { body: "w-8 h-16 bg-gray-800 border-2 border-gray-500 rounded-t-md", head: "w-6 h-6 bg-gray-300 rounded-full top-2", details: "w-full h-8 bg-black/50 bottom-0" };
      case CharacterClass.PALADIN:
        return { body: "w-12 h-18 bg-yellow-800 border-2 border-yellow-300 rounded-t-lg", head: "w-8 h-8 bg-yellow-100 rounded-full top-3", details: "w-10 h-10 bg-yellow-400 absolute left-1/2 -translate-x-1/2 top-4 rounded-md" };
      case CharacterClass.RANGER:
        return { body: "w-10 h-18 bg-green-900 border-2 border-green-500 rounded", head: "w-7 h-7 bg-green-200 rounded-full top-2", details: "w-4 h-14 bg-green-600 absolute right-0 top-2" };
      default:
        return { body: "w-10 h-14 bg-red-950 border-2 border-red-500/40 rounded-t-xl", head: "w-6 h-6 bg-red-200/20 rounded-full top-2", details: "w-full h-5 bg-red-900/80 bottom-0" };
    }
  };
  
  const miniStyle = getMiniatureStyle(characterClass);

  return (
    <div 
      className="relative w-full h-full perspective-2000 flex items-center justify-center p-6 overflow-hidden cursor-grab"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      
      <div className={`absolute inset-0 bg-[radial-gradient(circle,rgba(100,0,0,0.1)_0%,transparent_80%)] animate-pulse pointer-events-none ${isCritical ? 'bg-red-900/20' : ''}`} />

      <div 
        className={`relative w-full max-w-2xl aspect-square transform-board transition-transform duration-200 ease-out group ${isGlitching ? 'skew-x-2 translate-y-1' : ''}`}
        style={{ transform: `rotateX(${rotation.x}deg) rotateZ(${rotation.z}deg) translateY(-20px) scale(${zoom / 100})` }}
      >
        
        <div className="absolute inset-0 border-[24px] border-[#120808] bg-[#050202] rounded-2xl shadow-[0_60px_120px_rgba(0,0,0,1),inset_0_0_80px_rgba(255,0,0,0.15)] overflow-hidden">
            <div className="absolute inset-0 opacity-30 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />
        </div>
        
        <div className={`absolute -top-2 -left-2 w-14 h-14 border-t-4 border-l-4 ${isCritical ? 'border-red-500 animate-pulse' : 'border-red-600/60'} rounded-tl-2xl shadow-[0_0_15px_rgba(255,0,0,0.3)]`} />
        <div className={`absolute -top-2 -right-2 w-14 h-14 border-t-4 border-r-4 ${isCritical ? 'border-red-500 animate-pulse' : 'border-red-600/60'} rounded-tr-2xl shadow-[0_0_15px_rgba(255,0,0,0.3)]`} />
        <div className={`absolute -bottom-2 -left-2 w-14 h-14 border-b-4 border-l-4 ${isCritical ? 'border-red-500 animate-pulse' : 'border-red-600/60'} rounded-bl-2xl shadow-[0_0_15px_rgba(255,0,0,0.3)]`} />
        <div className={`absolute -bottom-2 -right-2 w-14 h-14 border-b-4 border-r-4 ${isCritical ? 'border-red-500 animate-pulse' : 'border-red-600/60'} rounded-br-2xl shadow-[0_0_15px_rgba(255,0,0,0.3)]`} />

        <div className={`absolute inset-6 overflow-hidden rounded-xl bg-black ${isCritical ? 'border-2 border-red-500 shadow-[inset_0_0_50px_rgba(255,0,0,0.5)]' : 'border border-red-900/20'}`}>
          <img 
            key={sceneImage}
            src={sceneImage} 
            alt={`Map Scene`} 
            className={`w-full h-full object-cover opacity-80 contrast-125 saturate-150 animate-fadeIn ${isGlitching ? 'hue-rotate-90 scale-105' : ''} ${isCritical ? 'sepia-[.5] hue-rotate-[-30deg]' : ''}`}
          />
          
          <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.4)_0px,rgba(0,0,0,0.4)_1px,transparent_1px,transparent_3px)] pointer-events-none" />
          <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(255,0,0,0.08)_50%),linear-gradient(90deg,transparent_50%,rgba(0,242,255,0.03)_50%)] bg-[size:100%_4px,4px_100%] pointer-events-none" />
          <div className="absolute inset-0 bg-[radial-gradient(circle,transparent_20%,rgba(30,5,0,0.85)_100%)] pointer-events-none" />

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 group-hover:scale-110 transition-transform duration-500">
             <div 
                className="relative transform-mini animate-mini-float"
                style={{
                    '--mini-rot-x': `${-rotation.x}deg`,
                    '--mini-rot-z': `${-rotation.z}deg`,
                } as React.CSSProperties}
             >
                <div className="absolute bottom-[-8px] left-1/2 -translate-x-1/2 w-16 h-8 bg-black/70 blur-xl rounded-full" />
                
                <div className="w-16 h-16 bg-[#111] border-4 border-red-900/60 rounded-full shadow-[0_0_30px_rgba(255,0,0,0.4)] flex items-center justify-center relative">
                   <div className={`${miniStyle.body} relative overflow-hidden shadow-inner`}>
                      <div className={`absolute left-1/2 -translate-x-1/2 ${miniStyle.head}`} />
                      <div className={`absolute ${miniStyle.details}`} />
                      <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(255,255,255,0.05)_2px,rgba(255,255,255,0.05)_4px)]" />
                   </div>
                   
                   <div className="absolute inset-0 border-2 border-cyan-500/20 rounded-full animate-pulse" />
                </div>
             </div>
          </div>
          
          {isCritical && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="terminal-font text-red-600 text-6xl font-bold opacity-20 animate-pulse tracking-[1em] rotate-12">CRÍTICO</span>
              </div>
          )}

          <div className="absolute bottom-10 right-10 w-20 h-20 rounded-full border-4 border-red-900/20 animate-ping opacity-20 pointer-events-none" />
        </div>

        <div className="absolute -bottom-8 left-0 w-full h-8 bg-[#0a0404] origin-top transform-side-bottom border-t border-white/5" />
        <div className="absolute -right-8 top-0 w-8 h-full bg-[#0e0606] origin-left transform-side-right border-l border-white/5" />
        
        <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 w-4/5 h-16 bg-[url('https://www.transparenttextures.com/patterns/dark-leather.png')] bg-[#120606] border-2 border-red-950 shadow-[0_20px_40px_rgba(0,0,0,0.8),0_0_35px_rgba(255,0,51,0.6)] flex flex-col items-center justify-center rounded-lg z-30 group-hover:border-red-600 transition-colors">
            <span className="terminal-font text-red-900 text-sm font-bold tracking-[0.6em] uppercase group-hover:text-red-600 transition-colors">Fortis et Stabilis Blo-Catena</span>
            <div className="w-1/2 h-0.5 bg-red-950 mt-1 relative overflow-hidden">
               <div className="absolute inset-0 bg-red-500 shadow-[0_0_10px_#ff0033] -translate-x-full animate-progress-flow" />
            </div>
        </div>
      </div>
      
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-red-900 terminal-font text-xs uppercase tracking-widest opacity-50 pointer-events-none">
        Arraste para rotacionar / Scroll para zoom
      </div>

      <style>{`
        .perspective-2000 {
          perspective: 2500px;
        }
        .transform-board {
          transform-style: preserve-3d;
        }
        .transform-side-bottom {
          transform: rotateX(-90deg);
        }
        .transform-side-right {
          transform: rotateY(90deg);
        }
        .transform-mini {
          transform: translateZ(40px) rotateX(var(--mini-rot-x, 0deg)) rotateZ(var(--mini-rot-z, 0deg));
        }
        @keyframes fadeIn {
          from { opacity: 0; filter: blur(15px); }
          to { opacity: 0.8; filter: blur(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 1.2s ease-out;
        }
        @keyframes mini-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-15px); }
        }
        .animate-mini-float {
          animation: mini-float 3s ease-in-out infinite;
        }
        @keyframes progress-flow {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        .animate-progress-flow {
          animation: progress-flow 4s linear infinite;
        }
      `}</style>
    </div>
  );
};

export default MapBoard3D;
