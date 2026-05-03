
import React, { useState } from 'react';
import { Npc } from '../types';
import CharacterSheet from './CharacterSheet';

interface ParadoxCharacterViewProps {
  contacts: Npc[];
}

const ParadoxCharacterView: React.FC<ParadoxCharacterViewProps> = ({ contacts }) => {
  const [selectedNpc, setSelectedNpc] = useState<Npc | null>(null);

  if (selectedNpc) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-black/50 backdrop-blur-lg relative">
        <CharacterSheet data={selectedNpc} />
        <button 
          onClick={() => setSelectedNpc(null)}
          className="absolute top-4 right-4 px-5 py-2 border-2 border-red-950 text-red-900 hover:text-red-500 terminal-font text-xs uppercase font-bold bg-black shadow-lg transition-all z-10"
        >
          Fechar Dossiê
        </button>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative overflow-hidden bg-black flex flex-col items-center justify-center p-8">
      <div 
        className="absolute inset-0 bg-cover bg-center opacity-30"
        style={{ backgroundImage: 'url(https://i.imgur.com/g0T4a5k.jpeg)' }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
      <div className="absolute inset-0 bg-[radial-gradient(circle,transparent_50%,rgba(0,0,0,0.9)_100%)]" />

      <h2 className="retro-title text-2xl md:text-4xl text-red-500 mb-8 z-10 text-center">DOSSIÊ: CORREDORES DA REDE</h2>
      
      <div className="w-full flex-1 flex items-center justify-center overflow-x-auto custom-scrollbar pb-4">
        <div className="flex gap-8 px-4 h-full">
          {contacts.map((contact, index) => (
            <div
              key={contact.name}
              onClick={() => setSelectedNpc(contact)}
              className="w-48 h-[28rem] flex-shrink-0 relative group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-2xl animate-float"
              style={{ animationDelay: `${index * 150}ms` }}
            >
              <div className="absolute inset-0 bg-cover bg-center rounded-lg shadow-lg border-2 border-white/10" style={{ backgroundImage: `url(${contact.cardImage})` }} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 rounded-lg group-hover:from-black" />
              <div className="absolute inset-0 rounded-lg border-2 border-transparent group-hover:border-amber-400 transition-colors" />
              
              <div className="absolute bottom-0 p-3 text-center w-full">
                <h3 className="font-bold text-white terminal-font text-lg tracking-wider uppercase">{contact.name}</h3>
                <p className="text-xs text-amber-400 uppercase tracking-widest">{contact.role}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        .animate-float {
          animation: float 6s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

export default ParadoxCharacterView;
