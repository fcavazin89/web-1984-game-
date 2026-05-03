
import React from 'react';
import { Character, Enemy, Npc } from '../types';

interface CharacterSheetProps {
  data: Character | Enemy | Npc;
  isGenerating?: boolean;
  onExpand?: () => void;
}

const isCharacter = (d: any): d is Character => 'class' in d;
const isEnemy = (d: any): d is Enemy => 'maxHp' in d && !('class' in d);
const isNpc = (d: any): d is Npc => 'role' in d;


const CharacterSheet: React.FC<CharacterSheetProps> = ({ data, isGenerating, onExpand }) => {
  const getEntityInfo = () => {
    let description = '';
    let age: string | number = '???';
    let attributes = null;
    let pericias: string[] = [];
    let title = '';
    let type: 'character' | 'enemy' | 'npc' | 'unknown' = 'unknown';

    if (isCharacter(data)) {
        description = data.background;
        age = data.age || '???';
        attributes = data.attributes;
        pericias = data.pericias || [];
        title = data.class;
        type = 'character';
    } else if (isEnemy(data)) {
        description = data.description;
        age = 'N/A';
        title = `Ameaça Nível-Protocolo`;
        type = 'enemy';
    } else if (isNpc(data)) {
        description = data.description;
        age = data.age || '???';
        title = `Contato - ${data.role}`;
        type = 'npc';
    }

    const base = {
      name: data.name,
      image: data.holoCardImage || (data as any).cardImage || "https://i.imgur.com/缺席.png",
      description,
      age,
      height: data.height || 'Desconhecida',
      weight: data.weight || 'Desconhecido',
      alignment: data.alignment || 'Não classificado',
      title,
      attributes,
      pericias,
      type
    };
    return base;
  };

  const charData = getEntityInfo();

  const borderColor = charData.type === 'character' ? 'border-cyan-600' : charData.type === 'enemy' ? 'border-red-600' : 'border-amber-500';
  const textColor = charData.type === 'character' ? 'text-cyan-400' : charData.type === 'enemy' ? 'text-red-400' : 'text-amber-400';


  return (
    <div className={`w-[450px] h-[640px] bg-gradient-to-b from-[#1a1010] to-[#0c0606] border-4 ${borderColor} rounded-lg flex flex-col shadow-[0_0_40px_rgba(0,0,0,0.8)] terminal-font text-white overflow-hidden relative`}>
      {/* Image and Title Section */}
      <div className="relative h-1/2 w-full flex-shrink-0 group">
        {isGenerating ? (
          <div className="w-full h-full flex items-center justify-center bg-black text-center p-4">
            <span className="terminal-font text-red-500 animate-pulse text-lg tracking-widest uppercase">GERANDO DOSSIÊ VISUAL...</span>
          </div>
        ) : (
          <img src={charData.image} alt={charData.name} className="absolute inset-0 w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent pointer-events-none" />
        
        {/* Expand Button Overlay */}
        {onExpand && (
            <button 
                onClick={onExpand}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/60 border border-white/50 text-white px-4 py-2 rounded uppercase font-bold text-sm tracking-widest opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 hover:border-red-400"
            >
                VISUALIZAR HOLO-CARD
            </button>
        )}

        <div className="absolute bottom-0 left-0 p-4 pointer-events-none">
          <h2 className="text-3xl font-bold tracking-widest uppercase text-shadow-heavy">{charData.name}</h2>
          <p className={`text-lg font-bold uppercase ${textColor}`}>{charData.title}</p>
        </div>
      </div>

      {/* Info Section */}
      <div className="flex-1 p-4 flex flex-col overflow-y-auto custom-scrollbar">
        {charData.attributes && (
          <>
            <h3 className="text-lg text-gray-400 border-b border-gray-700 pb-1 mb-3 uppercase tracking-widest">Atributos</h3>
            <div className="grid grid-cols-3 gap-3 text-center mb-4">
              {Object.entries(charData.attributes).map(([key, value]) => (
                <div key={key} className="bg-black/40 p-2 rounded border border-white/10">
                  <p className="text-sm uppercase text-gray-400">{key}</p>
                  <p className="text-2xl font-bold">{value as React.ReactNode}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {charData.pericias.length > 0 && (
            <>
                <h3 className="text-lg text-gray-400 border-b border-gray-700 pb-1 mb-3 uppercase tracking-widest">Perícias & Habilidades</h3>
                <div className="flex flex-wrap gap-2 mb-4">
                    {charData.pericias.map((pericia, idx) => (
                        <div key={idx} className="flex items-center gap-1 bg-cyan-950/40 border border-cyan-800 px-2 py-1 rounded-md text-xs uppercase tracking-wide text-cyan-200">
                            <span className="text-cyan-500">◆</span>
                            {pericia}
                        </div>
                    ))}
                </div>
            </>
        )}
        
        <h3 className="text-lg text-gray-400 border-b border-gray-700 pb-1 mb-3 uppercase tracking-widest">Dossiê</h3>
        <p className="text-base text-gray-300 mb-4 whitespace-pre-wrap flex-1">
            {charData.description}
        </p>

        <div className="grid grid-cols-2 gap-3 mt-auto pt-4 border-t border-white/10">
          <InfoField label="Altura" value={charData.height} />
          <InfoField label="Peso" value={charData.weight} />
          <InfoField label="Idade" value={String(charData.age)} />
          <InfoField label="Alinhamento" value={charData.alignment} />
        </div>
      </div>

      <div className="text-center py-2 text-xs text-gray-600 tracking-widest bg-black/50">
        // ARQUIVO CONFIDENCIAL: PROTOCOLO WESTLAND //
      </div>
       <style>{`.text-shadow-heavy { text-shadow: 2px 2px 5px rgba(0,0,0,0.7); }`}</style>
    </div>
  );
};

const InfoField = ({ label, value }: { label: string, value: string }) => (
    <div className="bg-black/40 p-1.5 rounded border border-white/10 text-center">
        <p className="text-xs uppercase text-gray-400">{label}</p>
        <p className="text-md font-bold">{value}</p>
    </div>
);

export default CharacterSheet;
