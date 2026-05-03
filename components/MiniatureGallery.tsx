
import React from 'react';
import { CharacterClass } from '../types';
import { SILICON_ORDER_ENEMIES } from '../constants';

interface MiniatureGalleryProps {
    characterClass: CharacterClass;
    images: Record<string, string>;
    videos: Record<string, string>;
    onGenerateImage: (name: string, description?: string) => void;
    onGenerateVideo: (name: string, description?: string) => void;
    onViewCard: (name: string, type: 'hero' | 'enemy') => void;
    generatingImageSet: Set<string>;
    generatingVideoSet: Set<string>;
}

const getMiniatureStyle = (charClass: string) => {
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
    // Inimigos
    case 'Verme de Dados':
       return { body: "w-12 h-8 bg-green-900 border-2 border-green-400 rounded-full", head: "w-4 h-4 bg-red-500 rounded-full top-0 left-0 animate-pulse", details: "w-full h-2 bg-green-500 top-1/2" };
    case 'Golem de Silício':
       return { body: "w-16 h-20 bg-blue-900 border-4 border-blue-500 rounded-sm", head: "w-10 h-8 bg-blue-300 rounded-sm top-[-10px]", details: "w-12 h-12 bg-cyan-400 absolute left-2 top-4 rounded-full animate-pulse" };
    case 'Espectro Digital':
       return { body: "w-10 h-16 bg-gray-400/50 border-2 border-white/50 rounded-t-full blur-sm", head: "w-6 h-6 bg-white/80 rounded-full top-2", details: "w-full h-full bg-white/10" };
    default:
      return { body: "w-10 h-14 bg-red-950 border-2 border-red-500/40 rounded-t-xl", head: "w-6 h-6 bg-red-200/20 rounded-full top-2", details: "w-full h-5 bg-red-900/80 bottom-0" };
  }
};

const MiniatureItem: React.FC<{ 
    type: string; 
    label: string; 
    subLabel?: string;
    image?: string;
    video?: string;
    onGenerateImage?: () => void;
    onGenerateVideo?: () => void;
    onViewCard?: () => void;
    isGeneratingImage?: boolean;
    isGeneratingVideo?: boolean;
}> = ({ type, label, subLabel, image, video, onGenerateImage, onGenerateVideo, onViewCard, isGeneratingImage, isGeneratingVideo }) => {
    const style = getMiniatureStyle(type);

    const handleDownloadVideo = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!video) return;
        const link = document.createElement('a');
        link.href = video;
        link.download = `${label.replace(/\s+/g, '_')}_Motion.mp4`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="flex flex-col items-center bg-black/40 p-4 rounded-xl border border-red-900/30 hover:border-red-500 transition-colors group relative">
            <div className="w-full h-48 flex items-center justify-center relative perspective-500 mb-2 overflow-hidden bg-black/50 rounded-lg">
                {video ? (
                    <div className="relative w-full h-full">
                        <video 
                            src={video} 
                            autoPlay 
                            loop 
                            muted 
                            playsInline
                            className="w-full h-full object-cover rounded-lg"
                        />
                        <div className="absolute top-2 right-2 bg-black/70 text-green-400 text-[10px] px-2 py-1 rounded border border-green-500/30 animate-pulse font-bold tracking-widest">MOTION LIVE</div>
                    </div>
                ) : image ? (
                    <div className="relative w-full h-full">
                        <img src={image} alt={label} className="w-full h-full object-contain drop-shadow-[0_0_10px_rgba(255,255,255,0.3)] hover:scale-110 transition-transform" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-50"></div>
                    </div>
                ) : (
                    <div className="relative transform-style-3d group-hover:animate-slow-spin transition-all">
                        <div className="absolute bottom-[-5px] left-1/2 -translate-x-1/2 w-12 h-6 bg-black/70 blur-md rounded-full transform rotate-x-90" />
                        <div className={`${style.body} relative overflow-hidden shadow-inner transform translate-z-2 mx-auto`}>
                            <div className={`absolute left-1/2 -translate-x-1/2 ${style.head}`} />
                            <div className={`absolute ${style.details}`} />
                        </div>
                    </div>
                )}
                
                {(isGeneratingImage || isGeneratingVideo) && (
                    <div className="absolute inset-0 bg-black/80 flex items-center justify-center flex-col z-20">
                        <div className="w-8 h-8 border-4 border-t-red-500 border-r-transparent border-b-red-500 border-l-transparent rounded-full animate-spin mb-2"></div>
                        <span className="terminal-font text-red-500 text-[10px] animate-pulse">
                            {isGeneratingVideo ? 'RENDERIZANDO VÍDEO...' : 'PINTANDO MINIATURA...'}
                        </span>
                    </div>
                )}
            </div>
            
            <div className="text-center mb-2 w-full">
                <div className="terminal-font text-red-500 font-bold uppercase text-sm truncate">{label}</div>
                {subLabel && <div className="text-[10px] text-red-800 uppercase tracking-widest truncate">{subLabel}</div>}
            </div>

            <div className="flex flex-col gap-2 w-full">
                {/* Botão Visualizar Card (Para Download) */}
                {onViewCard && (
                    <button
                        onClick={(e) => { e.stopPropagation(); onViewCard(); }}
                        className="text-[9px] bg-amber-900/40 hover:bg-amber-700 text-white px-3 py-1.5 rounded border border-amber-500/30 uppercase tracking-widest transition-all w-full flex items-center justify-center gap-1 font-bold"
                    >
                        <span>🔍</span> VISUALIZAR CARD / DL
                    </button>
                )}

                {!image && !video && onGenerateImage && (
                    <button 
                        onClick={(e) => { e.stopPropagation(); onGenerateImage(); }}
                        disabled={isGeneratingImage || isGeneratingVideo}
                        className="text-[9px] bg-red-900/40 hover:bg-red-700 text-white px-3 py-1 rounded border border-red-500/30 uppercase tracking-widest transition-all w-full"
                    >
                        GERAR VISUAL
                    </button>
                )}
                
                {/* Botão de geração de Vídeo */}
                {!video && onGenerateVideo && (
                    <button 
                        onClick={(e) => { e.stopPropagation(); onGenerateVideo(); }}
                        disabled={isGeneratingVideo}
                        className="text-[9px] bg-cyan-900/40 hover:bg-cyan-700 text-white px-3 py-1 rounded border border-cyan-500/30 uppercase tracking-widest transition-all w-full flex items-center justify-center gap-2"
                    >
                        <span>🎬</span> GERAR MOTION 3D
                    </button>
                )}

                {video && (
                    <button 
                        onClick={handleDownloadVideo}
                        className="text-[9px] bg-green-900/40 hover:bg-green-700 text-white px-3 py-1 rounded border border-green-500/30 uppercase tracking-widest transition-all w-full flex items-center justify-center gap-2"
                    >
                        <span>⬇</span> BAIXAR HOLO-MOTION
                    </button>
                )}
            </div>
        </div>
    );
};

const MiniatureGallery: React.FC<MiniatureGalleryProps> = ({ 
    characterClass, 
    images, 
    videos,
    onGenerateImage, 
    onGenerateVideo,
    onViewCard,
    generatingImageSet,
    generatingVideoSet
}) => {
  return (
    <div className="w-full h-full p-6 bg-black/80 overflow-y-auto custom-scrollbar">
        <h2 className="retro-title text-3xl text-red-600 mb-2 text-center uppercase tracking-widest">Galeria de Miniaturas</h2>
        <p className="text-center terminal-font text-red-800 mb-8 text-xs uppercase">COLEÇÃO DIGITAL DE ATIVOS</p>
        
        <div className="mb-8">
            <h3 className="terminal-font text-xl text-cyan-500 border-b border-cyan-900/50 pb-2 mb-4">SEU HERÓI</h3>
            <div className="flex justify-center max-w-sm mx-auto">
                <MiniatureItem 
                    type={characterClass} 
                    label="Você" 
                    subLabel={characterClass}
                    image={images[characterClass]} 
                    video={videos[characterClass]}
                    onGenerateImage={() => onGenerateImage(characterClass, `A generic fantasy cyberpunk ${characterClass}`)}
                    onGenerateVideo={() => onGenerateVideo(characterClass, `A generic fantasy cyberpunk ${characterClass}`)}
                    onViewCard={() => onViewCard(characterClass, 'hero')}
                    isGeneratingImage={generatingImageSet.has(characterClass)}
                    isGeneratingVideo={generatingVideoSet.has(characterClass)}
                />
            </div>
        </div>

        <div>
            <h3 className="terminal-font text-xl text-red-500 border-b border-red-900/50 pb-2 mb-4">INIMIGOS CONHECIDOS</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {Object.values(SILICON_ORDER_ENEMIES).map(enemy => (
                    <MiniatureItem 
                        key={enemy.name} 
                        type={enemy.name} 
                        label={enemy.name}
                        image={images[enemy.name]}
                        video={videos[enemy.name]}
                        onGenerateImage={() => onGenerateImage(enemy.name, enemy.description)}
                        onGenerateVideo={() => onGenerateVideo(enemy.name, enemy.description)}
                        onViewCard={() => onViewCard(enemy.name, 'enemy')}
                        isGeneratingImage={generatingImageSet.has(enemy.name)}
                        isGeneratingVideo={generatingVideoSet.has(enemy.name)}
                    />
                ))}
            </div>
        </div>
        
        <style>{`
            .perspective-500 { perspective: 500px; }
            .transform-style-3d { transform-style: preserve-3d; }
            .translate-z-2 { transform: translateZ(10px); }
            .rotate-x-90 { transform: rotateX(90deg); }
            
            @keyframes slow-spin {
                0% { transform: rotateY(0deg) rotateX(10deg); }
                100% { transform: rotateY(360deg) rotateX(10deg); }
            }
            .animate-slow-spin {
                animation: slow-spin 4s linear infinite;
            }
        `}</style>
    </div>
  );
};

export default MiniatureGallery;
