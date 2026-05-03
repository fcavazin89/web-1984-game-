
import React, { useEffect, useState, useRef } from 'react';
import { CombatState, Character, Npc } from '../types';
import { SILICON_ORDER_ENEMIES } from '../constants';

interface CombatArenaProps {
    combatState: CombatState;
    character: Character;
    combatImage: string | null;
    isVideoLoading: boolean;
    playerAnimation?: string | null;
    contacts?: Npc[];
    onTalkToNpc?: (npc: Npc) => void;
    onNpcAssist?: (npc: Npc) => void;
}

// Reutilizando lógica de estilo de miniatura (Fallback)
const getMiniatureStyle = (type: string) => {
  switch (type) {
    // Classes
    case 'Validator': return { body: "w-12 h-16 bg-slate-700 border-2 border-slate-400 rounded-t-lg", head: "w-8 h-8 bg-slate-500 rounded-full top-2", details: "w-full h-8 bg-slate-600 bottom-0" };
    case 'Barbarian': return { body: "w-14 h-16 bg-orange-900 border-2 border-orange-600 rounded-t-md", head: "w-8 h-8 bg-orange-300 rounded-full top-1", details: "w-4 h-12 bg-orange-700 absolute -left-1 top-4" };
    // ... (outros mapeamentos simplificados para exemplo)
    
    // Inimigos Específicos
    case 'Golem de Silício':
       return { body: "w-24 h-32 bg-blue-900 border-4 border-blue-500 rounded-sm shadow-[0_0_20px_blue]", head: "w-14 h-10 bg-blue-300 rounded-sm top-[-15px]", details: "w-16 h-16 bg-cyan-400 absolute left-3 top-6 rounded-full animate-pulse" };
    case 'Verme de Dados':
       return { body: "w-12 h-8 bg-green-900 border-2 border-green-400 rounded-full", head: "w-4 h-4 bg-red-500 rounded-full top-0 left-0 animate-pulse", details: "w-full h-2 bg-green-500 top-1/2" };
    default:
      // Default / Fallback
      return { body: "w-10 h-14 bg-gray-800 border-2 border-gray-500 rounded-t-xl", head: "w-6 h-6 bg-gray-400 rounded-full top-2", details: "w-full h-5 bg-black/50 bottom-0" };
  }
};

const CombatToken: React.FC<{ 
    type: string; 
    isEnemy?: boolean; 
    hp: number; 
    maxHp: number; 
    name: string; 
    animationClass?: string | null;
    imageSrc?: string;
}> = ({ type, isEnemy, hp, maxHp, name, animationClass, imageSrc }) => {
    const style = getMiniatureStyle(type);
    const hpPercent = (hp / maxHp) * 100;

    return (
        <div className={`relative flex flex-col items-center group ${isEnemy ? 'order-last' : 'order-first'} transition-all duration-300 ${animationClass || ''}`}>
            {/* HP Bar */}
            <div className="w-24 h-2 bg-gray-900 border border-gray-600 rounded-full mb-2 overflow-hidden relative">
                <div 
                    className={`h-full transition-all duration-500 ease-out ${isEnemy ? 'bg-red-600' : 'bg-green-500'}`} 
                    style={{ width: `${Math.max(0, hpPercent)}%` }}
                />
            </div>
            
            <div className="relative w-32 h-44 perspective-500 flex items-center justify-center">
                 <div className={`w-full h-full transform-style-3d transition-transform duration-500 ${isEnemy ? 'rotate-y-[-15deg]' : 'rotate-y-[15deg]'} group-hover:rotate-y-0 relative`}>
                     
                     {imageSrc ? (
                         <div className="absolute inset-0 bg-black rounded-lg border-2 border-opacity-50 overflow-hidden transform translate-z-10 shadow-2xl flex items-center justify-center group-hover:scale-105 transition-transform" 
                              style={{ borderColor: isEnemy ? '#dc2626' : '#06b6d4' }}>
                             <img src={imageSrc} alt={name} className="w-full h-full object-cover" />
                             <div className={`absolute inset-0 bg-gradient-to-t ${isEnemy ? 'from-red-900/60' : 'from-cyan-900/60'} to-transparent opacity-50`}></div>
                         </div>
                     ) : (
                         <div className={`${style.body} relative mx-auto transform translate-z-10 mt-8`}>
                            <div className={`absolute left-1/2 -translate-x-1/2 ${style.head}`} />
                            <div className={`absolute ${style.details}`} />
                         </div>
                     )}

                     <div className="absolute bottom-[-15px] left-1/2 -translate-x-1/2 w-24 h-8 bg-black/60 blur-md rounded-full transform rotate-x-90 translate-z-[-10px]" />
                 </div>
                 
                 {/* Damage Effect Overlay */}
                 {animationClass === 'animate-damage-glitch' && !isEnemy && (
                     <div className="absolute inset-0 bg-red-500/30 animate-pulse mix-blend-overlay pointer-events-none rounded-lg" />
                 )}
            </div>

            <div className={`terminal-font font-bold uppercase mt-3 text-sm tracking-wider px-2 py-1 bg-black/60 rounded border ${isEnemy ? 'text-red-500 border-red-900/50' : 'text-cyan-500 border-cyan-900/50'}`}>
                {name}
            </div>
        </div>
    );
};

const CombatArena: React.FC<CombatArenaProps> = ({ 
    combatState, character, combatImage, isVideoLoading, playerAnimation, 
    contacts, onTalkToNpc, onNpcAssist 
}) => {
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
      if (logRef.current) {
          logRef.current.scrollTop = logRef.current.scrollHeight;
      }
  }, [combatState.log]);

  const handleDownloadImage = () => {
      if (!combatImage) return;
      const link = document.createElement('a');
      link.href = combatImage;
      link.download = `Combat_Action_${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  return (
    <div className="w-full h-full relative bg-[#080505] overflow-hidden flex flex-row">
        {/* --- MAIN ARENA AREA (LEFT) --- */}
        <div className="flex-1 flex flex-col relative border-r-2 border-red-950/30">
            {(!combatState.active || !combatState.enemy) ? (
                // STATE: NO COMBAT ACTIVE
                <div className="w-full h-full flex flex-col items-center justify-center bg-black/90 relative">
                    <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20"></div>
                    <div className="absolute inset-0 bg-gradient-to-b from-black via-transparent to-black pointer-events-none"></div>
                    
                    <div className="text-center terminal-font text-gray-500 z-10 p-8 border-2 border-dashed border-red-900/30 rounded-xl bg-black/60 backdrop-blur-sm max-w-md">
                        <div className="mb-4">
                            <span className="text-4xl">🛡️</span>
                        </div>
                        <h2 className="text-2xl uppercase mb-2 text-red-600 tracking-widest">Nenhum Sinal Hostil</h2>
                        <p className="text-sm mb-6 text-gray-400">O scanner de longo alcance não detecta ameaças imediatas.</p>
                        
                        <div className="bg-red-950/20 p-4 rounded border border-red-900/30 text-left">
                            <p className="text-xs text-red-400 font-bold mb-2 uppercase">Protocolos Disponíveis:</p>
                            <ul className="text-xs text-gray-400 space-y-2 list-disc list-inside">
                                <li>Explore a <span className="text-amber-500">Jornada</span> para avançar.</li>
                                <li>Utilize o <span className="text-cyan-500">Link de Contatos</span> à direita para interagir com aliados.</li>
                                <li>Verifique seu <span className="text-green-500">Inventário</span>.</li>
                            </ul>
                        </div>
                    </div>
                </div>
            ) : (
                // STATE: ACTIVE COMBAT
                <>
                    {/* Background Atmosphere */}
                    <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')] opacity-30 animate-pulse" />
                    <div className="absolute inset-0 bg-gradient-to-b from-black via-transparent to-black" />
                    
                    {/* Header */}
                    <div className="relative z-10 p-4 text-center border-b border-red-900/30 bg-black/60 backdrop-blur-sm">
                        <h2 className="retro-title text-2xl text-red-600 uppercase tracking-widest">ARENA DE DUELO</h2>
                        <div className="text-xs text-red-800 terminal-font uppercase">RODADA {combatState.round}</div>
                    </div>

                    {/* Combat Zone */}
                    <div className="flex-1 flex items-center justify-around relative z-10 p-8">
                        <CombatToken 
                            type={character.class} 
                            hp={character.hp} 
                            maxHp={character.maxHp} 
                            name={character.name} 
                            animationClass={playerAnimation}
                            imageSrc={character.holoCardImage || character.cardImage}
                        />

                        {/* VS Center / Image Area */}
                        <div className="flex flex-col items-center justify-center w-full max-w-lg mx-4">
                            <div className="retro-title text-4xl text-amber-500 mb-4 animate-bounce">VS</div>
                            
                            <div className="w-full aspect-video bg-black border-4 border-amber-900/50 rounded-lg overflow-hidden shadow-[0_0_30px_rgba(255,100,0,0.2)] relative group">
                                {isVideoLoading ? (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80">
                                        <div className="w-12 h-12 border-4 border-t-amber-500 border-r-transparent border-b-amber-500 border-l-transparent rounded-full animate-spin mb-4" />
                                        <span className="terminal-font text-amber-500 animate-pulse tracking-widest">GERANDO AÇÃO DE COMBATE...</span>
                                    </div>
                                ) : combatImage ? (
                                    <div className="relative w-full h-full">
                                        <img 
                                            src={combatImage} 
                                            alt="Combat Action" 
                                            className="w-full h-full object-cover animate-fadeIn"
                                        />
                                        {/* Botão de Download Sobreposto na Imagem */}
                                        <button 
                                            onClick={handleDownloadImage}
                                            className="absolute bottom-2 right-2 bg-black/70 hover:bg-amber-600 text-white p-2 rounded border border-amber-500/50 text-xs uppercase font-bold transition-all opacity-0 group-hover:opacity-100 flex items-center gap-1"
                                            title="Baixar Cena"
                                        >
                                            ⬇ IMG
                                        </button>
                                    </div>
                                ) : (
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <span className="terminal-font text-gray-700 text-sm uppercase">AGUARDANDO AÇÃO DE DADOS...</span>
                                    </div>
                                )}
                                
                                {/* Overlay Scanlines */}
                                <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(0,0,0,0.3)_2px,rgba(0,0,0,0.3)_3px)] pointer-events-none" />
                            </div>
                            
                            {/* DETAILED COMBAT LOG */}
                            <div className="mt-4 w-full bg-black/80 border border-red-900/50 rounded h-32 flex flex-col overflow-hidden relative">
                                <div className="bg-red-900/20 px-2 py-1 flex justify-between items-center border-b border-red-900/30">
                                    <span className="text-[10px] text-red-500 font-bold uppercase">LOG TÁTICO</span>
                                    {combatImage && (
                                        <button 
                                            onClick={handleDownloadImage}
                                            className="text-[9px] text-amber-500 hover:text-white uppercase font-bold flex items-center gap-1"
                                        >
                                            ⬇ BAIXAR CENA
                                        </button>
                                    )}
                                </div>
                                <div 
                                    ref={logRef}
                                    className="flex-1 overflow-y-auto p-2 custom-scrollbar space-y-1"
                                >
                                    {combatState.log.length > 0 ? (
                                        combatState.log.map((entry, idx) => (
                                            <div key={idx} className={`text-xs terminal-font border-b border-white/5 pb-1 last:border-0 ${
                                                entry.includes('JOGADOR') ? 'text-cyan-400' : 
                                                entry.includes('INIMIGO') ? 'text-red-400' : 
                                                entry.includes('DERROTADO') ? 'text-amber-500 font-bold' : 'text-gray-400'
                                            }`}>
                                                <span className="opacity-50 mr-2">[{idx + 1}]</span>
                                                {entry}
                                            </div>
                                        ))
                                    ) : (
                                        <span className="text-gray-600 italic text-xs">Aguardando início do protocolo de combate...</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <CombatToken 
                            type={combatState.enemy.name} 
                            isEnemy 
                            hp={combatState.enemy.hp} 
                            maxHp={combatState.enemy.maxHp} 
                            name={combatState.enemy.name} 
                            imageSrc={combatState.enemy.holoCardImage || combatState.enemy.cardImage}
                        />
                    </div>
                </>
            )}
        </div>

        {/* --- RIGHT CONTACTS SIDEBAR (ALWAYS VISIBLE) --- */}
        <div className="w-80 bg-[#0a0505] flex flex-col z-20 shadow-[-10px_0_30px_rgba(0,0,0,0.8)] relative">
            {/* Sidebar Header */}
            <div className="p-4 bg-gradient-to-r from-[#1a0a0a] to-[#0a0505] border-b border-red-900/50 flex justify-between items-center">
                <div>
                    <h3 className="terminal-font text-cyan-500 font-bold uppercase text-lg tracking-widest flex items-center gap-2 text-shadow">
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_5px_#00ff00]"></span>
                        COMMS_LINK
                    </h3>
                    <div className="text-[9px] text-gray-500 uppercase mt-1 tracking-[0.2em]">CANAL ENCRIPTADO</div>
                </div>
                <div className="w-8 h-8 rounded-full border border-cyan-900 bg-black flex items-center justify-center">
                    <span className="text-cyan-500 text-xs">📶</span>
                </div>
            </div>

            {/* Contacts List */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-3 bg-[url('https://www.transparenttextures.com/patterns/diagmonds-light.png')] bg-fixed">
                {contacts && contacts.length > 0 ? (
                    contacts.map((npc) => (
                        <div key={npc.name} className="bg-black/80 border border-gray-800 hover:border-cyan-600 transition-all duration-300 p-3 rounded-lg group relative overflow-hidden shadow-lg">
                            {/* Hover Tech Effect */}
                            <div className="absolute inset-0 bg-cyan-500/5 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity" />
                            
                            <div className="flex items-start gap-3 relative z-10">
                                {/* Avatar */}
                                <div className="w-12 h-12 rounded border border-gray-600 group-hover:border-cyan-400 overflow-hidden shrink-0 relative bg-gray-900">
                                    <img 
                                        src={npc.holoCardImage || npc.cardImage || 'https://via.placeholder.com/48'} 
                                        alt={npc.name} 
                                        className="w-full h-full object-cover" 
                                    />
                                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-black border border-gray-600 flex items-center justify-center">
                                        <div className={`w-1.5 h-1.5 rounded-full ${combatState.active ? 'bg-amber-500' : 'bg-green-500'}`} />
                                    </div>
                                </div>
                                
                                {/* Info */}
                                <div className="flex-1 min-w-0">
                                    <h4 className="terminal-font text-gray-200 font-bold text-sm truncate group-hover:text-cyan-300 transition-colors">{npc.name}</h4>
                                    <p className="text-[10px] text-gray-500 uppercase tracking-wider truncate">{npc.role}</p>
                                    <p className="text-[9px] text-gray-600 italic truncate mt-0.5 opacity-70">"{npc.description.slice(0, 30)}..."</p>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="grid grid-cols-2 gap-2 mt-3 relative z-10">
                                {onTalkToNpc && (
                                    <button 
                                        onClick={() => onTalkToNpc(npc)}
                                        className="bg-cyan-950/40 hover:bg-cyan-900/60 text-cyan-400 text-[10px] py-1.5 border border-cyan-800 rounded uppercase font-bold tracking-wider transition-colors flex items-center justify-center gap-1"
                                        title="Iniciar Diálogo (Muda para Narrativa)"
                                    >
                                        <span>💬</span> FALAR
                                    </button>
                                )}
                                {onNpcAssist && (
                                    <button 
                                        onClick={() => onNpcAssist(npc)}
                                        className={`text-[10px] py-1.5 border rounded uppercase font-bold tracking-wider transition-all flex items-center justify-center gap-1 ${
                                            combatState.active 
                                            ? 'bg-red-950/40 hover:bg-red-900/60 text-red-400 border-red-800 cursor-pointer' 
                                            : 'bg-gray-900 text-gray-600 border-gray-800 cursor-not-allowed'
                                        }`}
                                        disabled={!combatState.active}
                                        title={combatState.active ? "Pedir Ajuda em Combate (Chance Aleatória)" : "Disponível apenas em combate"}
                                    >
                                        <span>⚔️</span> AJUDA
                                    </button>
                                )}
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="text-center text-gray-600 text-xs py-10 flex flex-col items-center">
                        <span className="text-2xl mb-2 opacity-50">📡</span>
                        <span>NENHUM CONTATO NA REDE</span>
                    </div>
                )}
            </div>
            
            {/* Footer status */}
            <div className="p-2 bg-black border-t border-red-900/30 text-[9px] text-center text-red-900 terminal-font uppercase tracking-[0.3em]">
                WESTLAND_NET_SECURE
            </div>
        </div>

        <style>{`
            .perspective-500 { perspective: 500px; }
            .transform-style-3d { transform-style: preserve-3d; }
            .translate-z-10 { transform: translateZ(10px); }
            .rotate-y-20 { transform: rotateY(20deg); }
            .text-shadow { text-shadow: 0 0 10px rgba(6,182,212,0.5); }
            
            /* Enemy Attack Animations */
            @keyframes golem-smash {
                0% { transform: scale(1); }
                40% { transform: scale(1.3) translateY(-30px); }
                60% { transform: scale(0.9) translateY(10px); }
                100% { transform: scale(1); }
            }
            .animate-golem-smash {
                animation: golem-smash 0.6s ease-in-out;
            }

            @keyframes worm-bite {
                0% { transform: translateX(0); }
                40% { transform: translateX(-40px) scaleX(1.2); }
                60% { transform: translateX(10px); }
                100% { transform: translateX(0); }
            }
            .animate-worm-bite {
                animation: worm-bite 0.4s ease-out;
            }

            /* Player Damage Animation */
            @keyframes damage-glitch {
                0% { transform: translateX(0); filter: brightness(1); }
                20% { transform: translateX(-10px) skewX(-10deg); filter: brightness(2) hue-rotate(90deg); }
                40% { transform: translateX(10px) skewX(10deg); filter: invert(1); }
                60% { transform: translateX(-5px); opacity: 0.5; }
                80% { transform: translateX(5px); opacity: 1; }
                100% { transform: translateX(0); filter: brightness(1); }
            }
            .animate-damage-glitch {
                animation: damage-glitch 0.4s linear;
            }
            @keyframes fadeIn {
                from { opacity: 0; filter: blur(5px); }
                to { opacity: 1; filter: blur(0); }
            }
            .animate-fadeIn {
                animation: fadeIn 0.5s ease-out forwards;
            }
        `}</style>
    </div>
  );
};

export default CombatArena;
