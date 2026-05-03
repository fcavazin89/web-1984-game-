
import React, { useState } from 'react';
import { JournalEntry } from '../types';

interface JournalProps {
  entries: JournalEntry[];
  onAddEntry: (entry: Omit<JournalEntry, 'id' | 'timestamp'>) => void;
  onDeleteEntry: (id: string) => void;
}

const Journal: React.FC<JournalProps> = ({ entries, onAddEntry, onDeleteEntry }) => {
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'manual' | 'system' | 'quest'>('all');
  const [isAdding, setIsAdding] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    
    onAddEntry({
      title: newTitle,
      content: newContent,
      type: 'manual',
      tags: ['anotação']
    });
    
    setNewTitle('');
    setNewContent('');
    setIsAdding(false);
  };

  const filteredEntries = entries.filter(entry => {
      if (activeTab === 'all') return true;
      if (activeTab === 'quest') return entry.type === 'quest' || entry.type === 'clue';
      return entry.type === activeTab;
  }).sort((a, b) => b.timestamp - a.timestamp);

  const getTypeColor = (type: string) => {
      switch(type) {
          case 'system': return 'text-amber-500 border-amber-900/50 bg-amber-950/10';
          case 'quest': return 'text-purple-400 border-purple-900/50 bg-purple-950/10';
          case 'clue': return 'text-cyan-400 border-cyan-900/50 bg-cyan-950/10';
          default: return 'text-green-400 border-green-900/50 bg-green-950/10';
      }
  };

  const getTypeIcon = (type: string) => {
      switch(type) {
          case 'system': return '⚙️ SISTEMA';
          case 'quest': return '📜 MISSÃO';
          case 'clue': return '🔍 PISTA';
          default: return '📝 NOTA';
      }
  };

  return (
    <div className="flex flex-col h-full bg-[#050505] border border-red-950/30 rounded-lg overflow-hidden relative">
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/grid-noise.png')] opacity-10 pointer-events-none" />
      
      {/* Header */}
      <div className="flex justify-between items-center p-4 border-b border-red-900/30 bg-black/40 backdrop-blur-sm z-10">
        <h2 className="retro-title text-xl text-green-500 uppercase tracking-widest drop-shadow-[0_0_5px_rgba(0,255,0,0.5)]">
            DIÁRIO DE BORDO v1.0
        </h2>
        <button 
            onClick={() => setIsAdding(!isAdding)}
            className={`px-4 py-2 border border-green-700 text-green-500 terminal-font uppercase text-sm hover:bg-green-900/30 transition-all ${isAdding ? 'bg-green-900/50 text-white' : ''}`}
        >
            {isAdding ? 'CANCELAR' : '+ NOVA ENTRADA'}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-red-900/20 bg-black/20 z-10">
          {['all', 'manual', 'quest', 'system'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={`flex-1 py-2 terminal-font uppercase text-sm border-r border-red-900/10 transition-colors ${activeTab === tab ? 'bg-red-900/20 text-red-400' : 'text-gray-500 hover:text-gray-300'}`}
              >
                  {tab === 'all' ? 'TODOS' : tab}
              </button>
          ))}
      </div>

      <div className="flex-1 flex flex-col overflow-hidden relative z-0">
          
          {/* Form Area */}
          <div className={`transition-all duration-300 overflow-hidden ${isAdding ? 'max-h-[300px] border-b border-green-900/30' : 'max-h-0'}`}>
              <form onSubmit={handleSubmit} className="p-4 bg-green-900/5 space-y-3">
                  <input 
                    type="text" 
                    placeholder="TÍTULO DO REGISTRO..."
                    value={newTitle}
                    onChange={e => setNewTitle(e.target.value)}
                    className="w-full bg-black/60 border border-green-900/30 p-2 text-green-400 terminal-font focus:border-green-500 focus:outline-none placeholder-green-900/50"
                  />
                  <textarea 
                    placeholder="DADOS DA OBSERVAÇÃO..."
                    value={newContent}
                    onChange={e => setNewContent(e.target.value)}
                    rows={3}
                    className="w-full bg-black/60 border border-green-900/30 p-2 text-green-400 terminal-font focus:border-green-500 focus:outline-none placeholder-green-900/50 custom-scrollbar resize-none"
                  />
                  <button type="submit" className="w-full py-2 bg-green-900/30 border border-green-600/50 text-green-400 hover:bg-green-800/50 terminal-font uppercase text-sm">
                      GRAVAR DADOS
                  </button>
              </form>
          </div>

          {/* List Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
              {filteredEntries.length === 0 ? (
                  <div className="text-center py-20 opacity-30">
                      <p className="terminal-font text-green-500 text-xl">NENHUM DADO REGISTRADO</p>
                      <p className="text-xs text-green-800 uppercase mt-2">O banco de memória está vazio.</p>
                  </div>
              ) : (
                  filteredEntries.map(entry => (
                      <div key={entry.id} className={`p-4 rounded border relative group animate-fadeIn ${getTypeColor(entry.type)}`}>
                          <div className="flex justify-between items-start mb-2">
                              <div>
                                  <span className="text-[10px] font-bold opacity-70 border border-current px-1 rounded mr-2 uppercase">
                                      {getTypeIcon(entry.type)}
                                  </span>
                                  <span className="terminal-font text-lg font-bold uppercase tracking-wide">{entry.title}</span>
                              </div>
                              <span className="text-[10px] opacity-50 terminal-font">
                                  {new Date(entry.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                              </span>
                          </div>
                          
                          <p className="terminal-font text-md opacity-90 whitespace-pre-wrap leading-relaxed">
                              {entry.content}
                          </p>

                          {entry.type === 'manual' && (
                              <button 
                                onClick={() => onDeleteEntry(entry.id)}
                                className="absolute top-2 right-2 text-red-900 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Apagar Registro"
                              >
                                  ✖
                              </button>
                          )}
                      </div>
                  ))
              )}
          </div>
      </div>
    </div>
  );
};

export default Journal;
