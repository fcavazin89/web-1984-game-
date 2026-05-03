
import React, { useState, useRef } from 'react';
import { Character, CharacterClass, GameState } from '../types';
import { CLASSES_INFO, CRYPT_HEROES, CHAPTER_6_MAP, GET_ITEM } from '../constants';

interface CharacterCreatorProps {
  onCreated: (char: Character, userPhoto?: string) => void;
  onLoad: (state: GameState) => void;
}

// Lógica visual extraída e adaptada do MapBoard3D para manter consistência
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

const MiniaturePreview: React.FC<{ charClass: CharacterClass }> = ({ charClass }) => {
  const miniStyle = getMiniatureStyle(charClass);

  return (
    <div className="w-full h-40 flex items-center justify-center relative perspective-500 mb-6 bg-black/40 rounded border border-red-900/30 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(255,0,0,0.1)_0%,transparent_70%)] animate-pulse" />
        <div className="absolute top-2 left-2 text-[10px] text-red-500 font-bold uppercase tracking-widest">Holo_Preview_v1</div>
        
        {/* Container rotativo */}
        <div className="relative transform-style-3d animate-slow-spin">
            <div className="absolute bottom-[-8px] left-1/2 -translate-x-1/2 w-16 h-8 bg-black/70 blur-xl rounded-full transform rotate-x-90" />
            
            <div className="w-16 h-16 bg-[#111] border-4 border-red-900/60 rounded-full shadow-[0_0_30px_rgba(255,0,0,0.4)] flex items-center justify-center relative transform-style-3d">
                <div className={`${miniStyle.body} relative overflow-hidden shadow-inner transform translate-z-2`}>
                    <div className={`absolute left-1/2 -translate-x-1/2 ${miniStyle.head}`} />
                    <div className={`absolute ${miniStyle.details}`} />
                    <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(255,255,255,0.05)_2px,rgba(255,255,255,0.05)_4px)]" />
                </div>
                
                <div className="absolute inset-0 border-2 border-cyan-500/20 rounded-full animate-pulse" />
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
                animation: slow-spin 8s linear infinite;
            }
        `}</style>
    </div>
  );
};

const CharacterCreator: React.FC<CharacterCreatorProps> = ({ onCreated, onLoad }) => {
  const [name, setName] = useState('');
  const [selectedClass, setSelectedClass] = useState<CharacterClass>(CharacterClass.BARBARIAN);
  const [gender, setGender] = useState<'masculino' | 'feminino'>('feminino');
  const [userPhoto, setUserPhoto] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCreate = () => {
    const heroInfo = CRYPT_HEROES[selectedClass][gender];
    const finalName = name.trim() || heroInfo.name;
    
    const info = CLASSES_INFO[selectedClass];
    const newChar: Character = {
      name: finalName,
      class: selectedClass,
      gender: gender,
      hp: info.hp,
      maxHp: info.hp,
      ac: info.ac,
      proficiencyBonus: 2,
      initiative: Math.floor((info.attributes.destreza - 10) / 2),
      tokens: 0,
      gas: info.gas,
      xp: 0,
      level: 1,
      inventory: [
          GET_ITEM('Lanterna de Ether'),
          GET_ITEM('Poção de Liquidez'),
          GET_ITEM('Óculos de Visão Noturna')
      ],
      statusEffects: [],
      baseAttributes: { ...info.attributes },
      attributes: { ...info.attributes },
      pericias: [...info.pericias],
      background: heroInfo.background,
      dilemaMoral: 0,
      position: CHAPTER_6_MAP.progression[0], // Posição inicial no mapa
      // Se houver foto do usuário, a imagem será gerada depois. Se não, usa a padrão.
      cardImage: userPhoto ? undefined : heroInfo.cardImage 
    };
    
    // Passa a foto do usuário (se houver) para o App.tsx gerenciar a geração
    onCreated(newChar, userPhoto || undefined);
  };

  const handleLoad = () => {
    const saved = localStorage.getItem('web1984_save');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        onLoad(parsed);
      } catch (e) {
        alert("Erro ao carregar sessão.");
      }
    } else {
      alert("Nenhum salvamento encontrado.");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              setUserPhoto(reader.result as string);
          };
          reader.readAsDataURL(file);
      }
  };

  const triggerFileInput = () => {
      fileInputRef.current?.click();
  };
  
  const currentHeroInfo = CRYPT_HEROES[selectedClass][gender];

  return (
    <div className="max-w-5xl mx-auto p-10 bg-[#0a0505] border-4 border-red-900 rounded-lg shadow-[0_0_60px_rgba(255,0,0,0.3)] backdrop-blur-sm">
      <h2 className="retro-title text-4xl text-red-600 mb-10 text-center uppercase tracking-[0.2em] flicker">Identificação do Protocolo</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="space-y-8">
          <div>
            <label className="block text-red-700 mb-3 font-bold terminal-font text-2xl tracking-widest uppercase">Codinome do Agente</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-black border-2 border-red-950 p-5 text-red-500 focus:border-red-600 outline-none terminal-font text-3xl uppercase shadow-[inset_0_0_20px_rgba(255,0,0,0.1)] transition-all"
              placeholder={currentHeroInfo.name}
            />
          </div>

          {/* SCANNER BIOMÉTRICO (UPLOAD) */}
          <div className="bg-black/50 p-4 border-2 border-dashed border-red-900/50 rounded-lg hover:border-red-600 transition-colors group">
               <label className="block text-red-700 mb-3 font-bold terminal-font text-xl tracking-widest uppercase flex items-center gap-2">
                   SCANNER BIOMÉTRICO <span className="text-xs text-red-900 bg-red-950/30 px-2 py-0.5 rounded">(OPCIONAL)</span>
               </label>
               <input 
                   type="file" 
                   ref={fileInputRef} 
                   onChange={handleFileChange} 
                   accept="image/*" 
                   className="hidden" 
               />
               <button 
                   onClick={triggerFileInput}
                   className="w-full h-32 flex flex-col items-center justify-center bg-[#0f0505] group-hover:bg-[#1a0a0a] transition-colors rounded relative overflow-hidden"
               >
                   {userPhoto ? (
                       <img src={userPhoto} alt="Scan" className="absolute inset-0 w-full h-full object-cover opacity-60" />
                   ) : (
                       <div className="text-center">
                           <span className="text-4xl mb-2 block">📷</span>
                           <span className="text-red-900 terminal-font uppercase text-sm">Clique para enviar foto</span>
                       </div>
                   )}
                   <div className="absolute inset-0 border-2 border-red-500/20 pointer-events-none rounded" />
                   {/* Linha de Scan Animation */}
                   <div className="absolute top-0 left-0 w-full h-1 bg-red-500/50 shadow-[0_0_15px_#ff0000] animate-[scan_2s_linear_infinite]" />
               </button>
               <p className="text-[10px] text-red-900 mt-2 terminal-font uppercase text-center">
                   *A imagem será processada pela IA para gerar seu avatar no estilo do jogo.
               </p>
          </div>

           <div>
              <label className="block text-red-700 mb-3 font-bold terminal-font text-2xl tracking-widest uppercase">Gênero do Casco</label>
              <div className="flex gap-4">
                  <button onClick={() => setGender('feminino')} className={`flex-1 p-3 terminal-font text-xl uppercase border-2 transition-all ${gender === 'feminino' ? 'bg-red-800 border-red-500 text-white' : 'bg-black border-red-950 text-red-800 hover:border-red-700'}`}>Feminino</button>
                  <button onClick={() => setGender('masculino')} className={`flex-1 p-3 terminal-font text-xl uppercase border-2 transition-all ${gender === 'masculino' ? 'bg-red-800 border-red-500 text-white' : 'bg-black border-red-950 text-red-800 hover:border-red-700'}`}>Masculino</button>
              </div>
            </div>

          <div>
            <label className="block text-red-700 mb-5 font-bold terminal-font text-2xl tracking-widest uppercase">Classe de Protocolo</label>
            <div className="grid grid-cols-1 gap-4 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
              {Object.entries(CRYPT_HEROES).map(([classKey, heroData]) => (
                <button
                  key={classKey}
                  onClick={() => setSelectedClass(classKey as CharacterClass)}
                  className={`p-5 border-2 transition-all text-left relative group overflow-hidden ${
                    selectedClass === classKey ? 'border-red-600 bg-red-950/20' : 'border-red-950 bg-black hover:border-red-800'
                  }`}
                >
                  <div className={`absolute left-0 top-0 w-1 h-full bg-red-600 transition-all ${selectedClass === classKey ? 'opacity-100' : 'opacity-0'}`} />
                  <div className="font-bold text-red-500 mb-2 terminal-font text-xl group-hover:translate-x-1 transition-transform">{heroData[gender].name}</div>
                  <div className="text-sm text-red-900 uppercase font-bold italic tracking-tighter">{classKey}</div>
                  <p className="text-xs text-gray-500 mt-2 normal-case non-italic">{heroData[gender].background}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-[#1a0a0a]/50 p-8 border-2 border-red-950 rounded-xl relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-red-900 to-transparent" />
            
            <h3 className="terminal-font text-red-600 text-2xl mb-6 border-b border-red-900/40 pb-3 flex justify-between items-center">
               <span>ATRIBUTOS BASE</span>
               <span className="text-xs text-red-900 animate-pulse">SYNCING_DATA...</span>
            </h3>
            
            {/* MINIATURE PREVIEW INSERTED HERE */}
            <MiniaturePreview charClass={selectedClass} />
            
            <div className="grid grid-cols-2 gap-6">
                {Object.entries(CLASSES_INFO[selectedClass].attributes).map(([attr, val]) => (
                    <div key={attr} className="flex flex-col border-l-2 border-red-900/30 pl-3 hover:border-red-600 transition-colors">
                        <span className="text-[10px] text-red-900 font-bold uppercase tracking-widest">{attr}</span>
                        <div className="flex items-center gap-3">
                            <span className="text-3xl text-red-500 terminal-font">{val as number}</span>
                            <span className="text-sm text-red-800 font-bold bg-red-900/10 px-1 rounded">({Math.floor(((val as number) - 10) / 2) >= 0 ? '+' : ''}{Math.floor(((val as number) - 10) / 2)})</span>
                        </div>
                    </div>
                ))}
            </div>

            <div className="mt-8 border-t border-red-950 pt-6">
                <span className="text-[10px] text-red-900 font-bold uppercase block mb-3 tracking-widest">Perícias_Configuradas:</span>
                <div className="flex flex-wrap gap-2">
                    {CLASSES_INFO[selectedClass].pericias.map((p: string) => (
                        <span key={p} className="text-[10px] bg-red-900/10 px-3 py-1.5 rounded-full text-red-700 border border-red-900/40 uppercase font-bold hover:bg-red-900/30 cursor-default transition-all shadow-sm">
                          {p}
                        </span>
                    ))}
                </div>
            </div>

            <div className="mt-8 bg-black/80 p-4 border border-red-900/30 rounded italic text-red-800 text-xs text-center terminal-font">
                "{currentHeroInfo.dilemaMoral}"
            </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-6 mt-10">
        <button 
          onClick={handleCreate} 
          className="flex-1 py-6 bg-red-700 hover:bg-red-600 text-white retro-title text-lg transition-all shadow-[0_0_30px_rgba(255,0,0,0.4)] hover:scale-[1.02] active:scale-[0.98] relative overflow-hidden group"
        >
          <span className="relative z-10">INICIAR UPLOAD DE CONSCIÊNCIA</span>
          <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
        </button>
        <button 
          onClick={handleLoad} 
          className="flex-1 py-6 bg-black border-2 border-red-950 text-red-900 terminal-font text-2xl uppercase tracking-[0.3em] hover:text-red-500 hover:border-red-700 transition-all shadow-lg"
        >
          SYNC_LEDGER_LOCAL
        </button>
      </div>
      <style>{`
        @keyframes scan {
            0% { top: 0; }
            50% { top: 100%; }
            100% { top: 0; }
        }
      `}</style>
    </div>
  );
};

export default CharacterCreator;
