
import React, { useState } from 'react';
import { CHAPTERS } from '../constants';
import { Episode } from '../types';

interface ChapterSelectionProps {
  onSelectEpisode: (chapterNumber: number, episode: Episode) => void;
  chapterImages: Record<number, string>;
  generatingChapterImages: Set<number>;
  onOpenWorldMap: () => void;
}

const ChapterSelection: React.FC<ChapterSelectionProps> = ({ onSelectEpisode, chapterImages, generatingChapterImages, onOpenWorldMap }) => {
  const [selectedChapter, setSelectedChapter] = useState<number | null>(null);

  const chapters = Object.values(CHAPTERS);

  const handleChapterClick = (chapterNumber: number) => {
    setSelectedChapter(prev => (prev === chapterNumber ? null : chapterNumber));
  };

  const handleDownloadMap = (e: React.MouseEvent, chapterNumber: number, imageUrl: string) => {
      e.stopPropagation(); // Previne abertura do card do capítulo
      const link = document.createElement('a');
      link.href = imageUrl;
      link.download = `Chapter_${chapterNumber}_Map.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  return (
    <div className="w-full h-full p-8 bg-black/50 overflow-y-auto custom-scrollbar flex flex-col items-center">
      <h1 className="retro-title text-4xl text-red-600 mb-4 text-center uppercase tracking-widest flicker">
        A JORNADA PELA WESTLAND
      </h1>
      <button
        onClick={onOpenWorldMap}
        className="mb-10 px-6 py-3 border-2 border-amber-950 text-amber-700 hover:text-amber-400 hover:border-amber-700 terminal-font text-lg uppercase font-bold bg-black/30 shadow-lg transition-all"
      >
        VER MAPA DA WESTLAND
      </button>
      <div className="w-full max-w-7xl grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {chapters.map(chapter => {
          const imageUrl = chapterImages[chapter.number];
          const isGenerating = generatingChapterImages.has(chapter.number);

          return (
            <div key={chapter.number} className="flex flex-col">
              <div 
                className="relative w-full h-48 rounded-lg overflow-hidden border-4 border-red-950 cursor-pointer group hover:border-amber-500 transition-all duration-300"
                onClick={() => handleChapterClick(chapter.number)}
              >
                {isGenerating ? (
                    <div className="w-full h-full flex items-center justify-center bg-black text-center p-4">
                        <span className="terminal-font text-red-500 animate-pulse text-sm">GERANDO DADOS DO MAPA...</span>
                    </div>
                ) : (
                    <img src={imageUrl || 'https://via.placeholder.com/400x225/0a0505/ff0033?text=SINAL+PERDIDO'} alt={chapter.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                )}
                
                {imageUrl && !isGenerating && (
                    <button 
                        onClick={(e) => handleDownloadMap(e, chapter.number, imageUrl)}
                        className="absolute top-2 right-2 bg-black/70 hover:bg-red-600 text-white p-2 rounded border border-white/20 z-10 transition-colors"
                        title="Baixar Mapa"
                    >
                        ⬇ PNG
                    </button>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent pointer-events-none" />
                <div className="absolute bottom-0 p-4 pointer-events-none">
                  <h2 className="terminal-font text-2xl text-white font-bold uppercase tracking-wider">{`Capítulo ${chapter.number}`}</h2>
                  <h3 className="text-sm text-red-500 uppercase tracking-widest">{chapter.title}</h3>
                </div>
              </div>

              {selectedChapter === chapter.number && (
                <div className="bg-[#1a0a0a] border-x-2 border-b-2 border-amber-800/50 p-4 mt-[-4px] rounded-b-lg animate-slide-down">
                   <h4 className="terminal-font text-amber-400 mb-3 text-lg border-b border-amber-900/50 pb-2">Episódios</h4>
                   <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-2">
                      {chapter.episodes.map(episode => (
                          <button 
                              key={episode.number} 
                              onClick={() => onSelectEpisode(chapter.number, episode)}
                              className="w-full text-left p-3 bg-black/40 hover:bg-amber-950/30 rounded transition-colors group"
                          >
                              <p className="terminal-font text-amber-200 group-hover:text-white">
                                  <span className="font-bold">{episode.number}:</span> {episode.title}
                              </p>
                              <p className="text-xs text-amber-700 group-hover:text-amber-400 italic mt-1">
                                  {episode.objective}
                              </p>
                          </button>
                      ))}
                   </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
      <style>{`
        @keyframes slide-down {
            from { opacity: 0; transform: translateY(-20px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-down {
            animation: slide-down 0.5s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default ChapterSelection;
