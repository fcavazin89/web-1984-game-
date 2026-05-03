
import React, { useState, MouseEvent, CSSProperties, useRef } from 'react';
import { Character, Enemy, Npc } from '../types';

interface CharacterCardProps {
  data: Character | Enemy | Npc;
  isGenerating?: boolean;
}

const CharacterCard: React.FC<CharacterCardProps> = ({ data, isGenerating }) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [glareStyle, setGlareStyle] = useState<CSSProperties>({});
  
  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);

  const isCharacter = (d: any): d is Character => 'class' in d;
  const isEnemy = (d: any): d is Enemy => 'maxHp' in d && !('class' in d);
  const isNpc = (d: any): d is Npc => 'role' in d;

  const isGolem = data.name === "Golem de Silício";

  // Check for status effects
  const hasLag = isCharacter(data) && data.statusEffects.some(e => e.name === 'Lag');
  const hasNightVision = isCharacter(data) && data.statusEffects.some(e => e.name === 'Visão Noturna');

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const { left, top, width, height } = card.getBoundingClientRect();
    const x = e.clientX - left;
    const y = e.clientY - top;
    const rotateX = -1 * ((y - height / 2) / (height / 2)) * 10;
    const rotateY = ((x - width / 2) / (width / 2)) * 10;
    const glareX = (x / width) * 100;
    const glareY = (y / height) * 100;

    setGlareStyle({
      transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
      '--glare-x': `${glareX}%`,
      '--glare-y': `${glareY}%`,
      '--pointer-x': `${(x / width) * 100}%`,
      '--pointer-y': `${(y / height) * 100}%`,
    } as CSSProperties);
  };

  const handleMouseLeave = () => {
    setGlareStyle({ transform: 'rotateX(0deg) rotateY(0deg)' });
  };
  
  const handleDownload = async (side: 'front' | 'back', e: React.MouseEvent) => {
    e.stopPropagation();
    
    // @ts-ignore
    if (typeof window.html2canvas === 'undefined') {
        alert("Erro: Biblioteca de captura não carregada.");
        return;
    }

    const element = side === 'front' ? frontRef.current : backRef.current;
    if (!element) return;

    // Save original styles
    const originalTransform = element.style.transform;
    const originalFilter = element.style.filter;
    const originalBackfaceVisibility = element.style.backfaceVisibility;
    
    // Reset styles for clean capture without 3D perspective issues
    // IMPORTANT: Temporarily remove backface-hidden so html2canvas sees it
    element.style.transform = 'none'; 
    element.style.backfaceVisibility = 'visible';
    // For back side, we need to counter the parent rotation if it exists, but html2canvas captures element state.
    // However, if the parent is hidden, children might be ignored. 
    
    try {
        // @ts-ignore
        const canvas = await window.html2canvas(element, {
            backgroundColor: null,
            scale: 3, // Higher scale for better quality
            useCORS: true,
            logging: false,
            allowTaint: true,
            onclone: (clonedDoc) => {
                const clonedElement = clonedDoc.querySelector(side === 'front' ? '[data-card-front]' : '[data-card-back]') as HTMLElement;
                if (clonedElement) {
                    clonedElement.style.transform = 'none';
                    clonedElement.style.backfaceVisibility = 'visible';
                    clonedElement.style.visibility = 'visible';
                }
            }
        });

        const link = document.createElement('a');
        link.download = `${data.name.replace(/\s+/g, '_')}_${side}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    } catch (err) {
        console.error("Erro ao exportar card:", err);
        alert("Não foi possível gerar a imagem.");
    } finally {
        // Restore styles
        element.style.transform = originalTransform;
        element.style.filter = originalFilter;
        element.style.backfaceVisibility = originalBackfaceVisibility;
    }
  };

  const getCardType = (): string => {
    if (isCharacter(data)) return data.class;
    if (isEnemy(data)) return 'Monstro';
    if (isNpc(data)) return data.role;
    return 'Entidade';
  };

  const getDescription = (): string => {
    if (isCharacter(data)) return data.background;
    return (data as any).description || '';
  };

  const cardData = {
    name: data.name,
    image: data.holoCardImage || (data as any).cardImage || "https://i.imgur.com/缺席.png",
    type: getCardType(),
    description: getDescription(),
    hp: isCharacter(data) || isEnemy(data) ? `${data.hp}/${data.maxHp}` : null,
    ac: isCharacter(data) || isEnemy(data) ? data.ac : null,
    attributes: isCharacter(data) ? data.attributes : null
  };

  // Cores baseadas no tipo
  const borderClass = isCharacter(data) ? 'border-cyan-500' : isEnemy(data) ? (isGolem ? 'border-blue-500 shadow-[0_0_20px_rgba(0,100,255,0.4)]' : 'border-red-600') : 'border-amber-500';
  const glowColor = isCharacter(data) ? '#06b6d4' : isEnemy(data) ? (isGolem ? '#3b82f6' : '#dc2626') : '#f59e0b';
  const nameColor = isCharacter(data) ? 'text-cyan-500' : isEnemy(data) ? (isGolem ? 'text-blue-400' : 'text-red-500') : 'text-amber-500';
  
  return (
    <div className="flex flex-col items-center gap-4">
        
        {/* Header Externo do Container */}
        <div className="flex flex-col items-center text-center gap-2 mb-2 w-full max-w-[340px]">
            <h1 className={`retro-title text-xl md:text-2xl leading-tight uppercase tracking-tighter drop-shadow-[2px_2px_0_rgba(0,0,0,1)] ${nameColor}`}>
                {cardData.name}
                {isGolem && <span className="ml-2 text-sm align-middle animate-pulse">⚙️</span>}
            </h1>
            <div 
                className="h-1 w-full rounded-full opacity-80" 
                style={{ 
                    backgroundColor: glowColor,
                    boxShadow: `0 0 15px ${glowColor}`
                }} 
            />
        </div>

        <div 
            className="w-[340px] h-[500px] perspective-1000 group select-none"
            onMouseEnter={() => setIsFlipped(true)}
            onMouseLeave={() => setIsFlipped(false)}
        >
            <div 
                className={`w-full h-full relative transition-transform duration-700 transform-style-preserve-3d ${isFlipped ? 'rotate-y-180' : ''}`}
            >
                {/* --- FRONT OF CARD --- */}
                <div 
                    ref={frontRef}
                    data-card-front
                    className="absolute w-full h-full backface-hidden rounded-xl overflow-hidden shadow-2xl bg-[#050505]"
                    onMouseMove={handleMouseMove}
                    onMouseLeave={handleMouseLeave}
                    style={glareStyle}
                >
                    {/* 1. Full Background Image with Status Effects */}
                    <div className="absolute inset-0 bg-black overflow-hidden">
                         {data.holoCardImage ? (
                            <img 
                                src={cardData.image} 
                                alt={cardData.name} 
                                className={`w-full h-full object-cover object-top scale-[1.02] 
                                    ${hasLag ? 'animate-glitch-skew opacity-80' : ''}
                                    ${hasNightVision ? 'brightness-125 sepia-1 hue-rotate-[90deg] contrast-125' : ''}
                                    ${isGolem ? 'contrast-125 saturate-50 brightness-110' : ''}
                                `} 
                                crossOrigin="anonymous" 
                            />
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-center p-4 terminal-font bg-gray-900">
                                <span className={`text-red-500 ${isGenerating ? 'animate-pulse' : ''} text-2xl`}>
                                    {isGenerating ? 'RENDERIZANDO...' : 'SEM SINAL'}
                                </span>
                            </div>
                        )}
                        
                        {/* Status Overlays */}
                        {hasLag && (
                            <div className="absolute inset-0 pointer-events-none z-10 animate-scanlines"></div>
                        )}
                        {hasNightVision && (
                            <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle,transparent_40%,rgba(0,20,0,0.9)_100%)] mix-blend-multiply border-8 border-green-900/50 rounded-xl" />
                        )}
                        {/* Brilho Mecânico sutil para o Golem */}
                        {isGolem && (
                            <div className="absolute inset-0 bg-gradient-to-tr from-blue-900/10 via-transparent to-blue-500/10 pointer-events-none mix-blend-overlay" />
                        )}
                    </div>

                    {/* 2. Dark Gradient Overlay for Text Readability */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-90" />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-transparent opacity-60" />

                    {/* 3. Tech Frame Overlay (SVG) */}
                    <div className="absolute inset-0 pointer-events-none z-10">
                        <svg width="100%" height="100%" viewBox="0 0 340 500" preserveAspectRatio="none">
                            <defs>
                                <filter id="glow">
                                    <feGaussianBlur stdDeviation="2.5" result="coloredBlur"/>
                                    <feMerge>
                                        <feMergeNode in="coloredBlur"/>
                                        <feMergeNode in="SourceGraphic"/>
                                    </feMerge>
                                </filter>
                            </defs>
                            {/* Outer Border */}
                            <path 
                                d="M 20,10 L 320,10 L 330,20 L 330,480 L 320,490 L 20,490 L 10,480 L 10,20 Z" 
                                fill="none" 
                                stroke={glowColor} 
                                strokeWidth="3"
                                filter="url(#glow)"
                                className="opacity-80"
                            />
                            {/* Inner Details */}
                            <path d="M 30,30 L 60,30" stroke={glowColor} strokeWidth="1" />
                            <path d="M 280,30 L 310,30" stroke={glowColor} strokeWidth="1" />
                            <path d="M 30,470 L 60,470" stroke={glowColor} strokeWidth="1" />
                            <path d="M 280,470 L 310,470" stroke={glowColor} strokeWidth="1" />
                            
                            {/* Corner Accents */}
                            <circle cx="20" cy="20" r="2" fill={glowColor} />
                            <circle cx="320" cy="20" r="2" fill={glowColor} />
                            <circle cx="320" cy="480" r="2" fill={glowColor} />
                            <circle cx="20" cy="480" r="2" fill={glowColor} />
                        </svg>
                    </div>

                    {/* 4. Content Content */}
                    <div className="absolute top-4 w-full text-center z-20">
                        <div className="inline-block px-4 py-1 bg-black/60 border-x border-white/20 backdrop-blur-md">
                             <span className="terminal-font text-white/90 text-sm tracking-[0.3em] font-bold uppercase">{cardData.type}</span>
                        </div>
                    </div>

                    {/* 5. Stats Badges (If Combatant) */}
                    {(cardData.hp || cardData.ac) && (
                        <div className="absolute top-1/3 right-2 flex flex-col gap-2 z-20">
                            {cardData.ac && (
                                <div className="w-8 h-8 rounded border border-white/30 bg-black/60 flex items-center justify-center backdrop-blur-sm" title="Armor Class">
                                    <span className="text-cyan-400 font-bold text-xs">🛡 {cardData.ac}</span>
                                </div>
                            )}
                            {cardData.hp && !isGolem && (
                                <div className="w-8 h-8 rounded border border-white/30 bg-black/60 flex items-center justify-center backdrop-blur-sm" title="Health">
                                    <span className="text-red-500 font-bold text-xs">♥ {cardData.hp.split('/')[0]}</span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Golem Specific UI Overlay */}
                    {isGolem && isEnemy(data) && (
                        <div className="absolute bottom-16 left-4 right-4 z-20">
                             <div className="flex justify-between text-[10px] text-blue-300 font-bold uppercase mb-1 terminal-font">
                                <span>Integridade Estrutural</span>
                                <span>{data.hp}/{data.maxHp}</span>
                             </div>
                             <div className="w-full h-3 bg-black/80 border border-blue-900 rounded-sm overflow-hidden relative">
                                <div 
                                    className="h-full bg-blue-600 shadow-[0_0_10px_#2563eb]" 
                                    style={{ width: `${(data.hp / data.maxHp) * 100}%` }}
                                />
                                <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent,transparent_10px,rgba(0,0,0,0.8)_10px,rgba(0,0,0,0.8)_11px)] pointer-events-none" />
                             </div>
                             <div className="flex justify-end mt-1">
                                <span className="text-[9px] bg-blue-900/50 text-blue-200 px-2 py-0.5 rounded border border-blue-500/30 flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse"></span>
                                    ONLINE
                                </span>
                             </div>
                        </div>
                    )}
                    
                    {/* Status Icons */}
                    {(hasLag || hasNightVision) && (
                        <div className="absolute top-1/3 left-2 flex flex-col gap-2 z-20">
                            {hasLag && <div className="text-[10px] bg-red-900/80 px-1 rounded text-white animate-pulse border border-red-500/50">⚠ LAG DETECTADO</div>}
                            {hasNightVision && <div className="text-[10px] bg-green-900/80 px-1 rounded text-white border border-green-500/50">☾ VISÃO NOTURNA</div>}
                        </div>
                    )}

                    {/* 6. Holographic Overlay */}
                    <div 
                        className="holo-foil absolute inset-0 pointer-events-none opacity-0 transition-opacity duration-300 z-30 mix-blend-color-dodge"
                        style={{
                            background: `linear-gradient(115deg, transparent 20%, rgba(255,255,255,0.4) 40%, rgba(255,0,255,0.4) 45%, rgba(0,255,255,0.4) 50%, transparent 80%)`,
                            backgroundSize: '300% 300%',
                            backgroundPosition: 'var(--pointer-x) var(--pointer-y)'
                        }}
                    />
                </div>

                {/* --- BACK OF CARD --- */}
                <div 
                    ref={backRef}
                    data-card-back
                    className={`absolute w-full h-full backface-hidden rounded-xl overflow-hidden border-4 ${borderClass} shadow-2xl bg-[#080808] rotate-y-180 p-6 flex flex-col text-white terminal-font`}
                    style={{ backgroundImage: `url(https://www.transparenttextures.com/patterns/carbon-fibre.png)` }}
                >
                    <div className="text-center pb-4 border-b border-white/10 mb-4">
                        <h3 className="retro-title text-lg text-white mb-1 uppercase">{cardData.name}</h3>
                        <p className="text-xs text-gray-400 uppercase tracking-widest">{cardData.type}</p>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 mb-4">
                        <p className="text-sm text-gray-300 leading-relaxed text-justify">
                            {cardData.description}
                        </p>
                    </div>

                    {cardData.attributes && (
                        <div className="grid grid-cols-2 gap-2 text-center mb-4 text-xs">
                             {Object.entries(cardData.attributes).slice(0, 6).map(([key, val]) => (
                                 <div key={key} className="flex justify-between bg-white/5 px-2 py-1 rounded">
                                     <span className="text-gray-500 uppercase">{key.slice(0,3)}</span>
                                     <span className="text-white font-bold">{val as number}</span>
                                 </div>
                             ))}
                        </div>
                    )}
                    
                    <div className="mt-auto pt-4 border-t border-white/10 text-center">
                        <div className="text-[10px] text-gray-600 uppercase tracking-[0.3em]">WESTLAND TCG</div>
                    </div>
                </div>
            </div>
            <style>{`
                .perspective-1000 { perspective: 1000px; }
                .transform-style-preserve-3d { transform-style: preserve-3d; }
                .rotate-y-180 { transform: rotateY(180deg); }
                .backface-hidden { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
                
                .group:hover .holo-foil { opacity: 0.6; }
                
                .stroke-text {
                    -webkit-text-stroke: 1px black;
                    paint-order: stroke fill;
                }
                
                @keyframes glitch-skew {
                    0% { transform: skew(0deg); }
                    20% { transform: skew(-2deg); }
                    40% { transform: skew(2deg); }
                    60% { transform: skew(-1deg); }
                    80% { transform: skew(1deg); }
                    100% { transform: skew(0deg); }
                }
                .animate-glitch-skew {
                    animation: glitch-skew 0.3s infinite;
                }
                
                @keyframes scanlines {
                    0% { background-position: 0 0; }
                    100% { background-position: 0 100%; }
                }
                .animate-scanlines {
                    background: linear-gradient(to bottom, rgba(255,255,255,0), rgba(255,255,255,0) 50%, rgba(0,0,0,0.2) 50%, rgba(0,0,0,0.2));
                    background-size: 100% 4px;
                    animation: scanlines 0.5s linear infinite;
                }
            `}</style>
        </div>

        {/* Export Buttons */}
        <div className="flex gap-4">
            <button 
                onClick={(e) => handleDownload('front', e)}
                className="px-6 py-3 bg-black border border-cyan-900 text-cyan-500 hover:bg-cyan-900/20 hover:text-cyan-300 terminal-font text-sm uppercase flex items-center gap-2 rounded transition-all font-bold shadow-lg"
            >
                <span className="text-lg">⬇</span> PNG Frente
            </button>
            <button 
                onClick={(e) => handleDownload('back', e)}
                className="px-6 py-3 bg-black border border-red-900 text-red-500 hover:bg-red-900/20 hover:text-red-300 terminal-font text-sm uppercase flex items-center gap-2 rounded transition-all font-bold shadow-lg"
            >
                <span className="text-lg">⬇</span> PNG Verso
            </button>
        </div>
    </div>
  );
};

export default CharacterCard;
