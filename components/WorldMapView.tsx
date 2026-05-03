
import React from 'react';

interface WorldMapViewProps {
  imageUrl: string | null;
  isLoading: boolean;
  onClose: () => void;
  onRetry?: () => void;
}

const WorldMapView: React.FC<WorldMapViewProps> = ({ imageUrl, isLoading, onClose, onRetry }) => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-fadeIn">
      <div className="w-full max-w-6xl h-[90vh] bg-black border-4 border-red-900 p-4 rounded-xl shadow-[0_0_50px_rgba(255,0,0,0.5)] flex flex-col relative">
        <div className="flex justify-between items-center mb-4 pb-2 border-b-2 border-red-900/50">
            <h2 className="retro-title text-2xl text-red-600 uppercase">Mapa Global da Westland</h2>
            <button 
                onClick={onClose}
                className="px-5 py-2 border-2 border-red-950 text-red-900 hover:text-red-500 terminal-font text-xs uppercase font-bold bg-black shadow-lg transition-all"
            >
                FECHAR MAPA
            </button>
        </div>
        
        <div className="flex-1 w-full h-full bg-black/50 border border-red-950/30 rounded-lg flex items-center justify-center overflow-hidden flex-col gap-4">
            {isLoading && (
                 <div className="text-center p-4">
                    <span className="terminal-font text-amber-500 animate-pulse text-2xl tracking-widest block mb-2">SINCRONIZANDO SATÉLITES...</span>
                    <span className="text-xs text-red-800 uppercase tracking-[0.5em]">Aguarde transmissão de dados</span>
                </div>
            )}
            {!isLoading && imageUrl && (
                <img src={imageUrl} alt="Mapa da Westland" className="w-full h-full object-contain" />
            )}
            {!isLoading && !imageUrl && (
                <div className="text-center p-4 flex flex-col items-center gap-6">
                    <span className="terminal-font text-red-600 text-4xl tracking-widest flicker">SINAL PERDIDO</span>
                    <span className="text-sm text-red-800 uppercase tracking-widest max-w-md">
                        A conexão com a grade de satélites da Westland foi interrompida por interferência atmosférica ou firewall corporativo.
                    </span>
                    {onRetry && (
                        <button 
                            onClick={onRetry}
                            className="px-8 py-4 border-2 border-red-600 bg-red-950/30 text-red-500 hover:bg-red-900 hover:text-white terminal-font text-lg uppercase font-bold transition-all shadow-[0_0_20px_rgba(255,0,0,0.2)]"
                        >
                            RECONECTAR SATÉLITE
                        </button>
                    )}
                </div>
            )}
        </div>
      </div>
      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .animate-fadeIn { animation: fadeIn 0.5s ease-out forwards; }
      `}</style>
    </div>
  );
};

export default WorldMapView;
