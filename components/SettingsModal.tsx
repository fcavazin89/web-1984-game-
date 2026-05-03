
import React, { useState } from 'react';
import { GameSettings } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GameSettings;
  onUpdateSettings: (settings: GameSettings) => void;
  onReset: () => void;
  onSave: (name?: string) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onUpdateSettings, onReset, onSave }) => {
  const [saveName, setSaveName] = useState('');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="w-full max-w-md bg-black border-4 border-red-900 p-8 rounded-xl shadow-[0_0_50px_rgba(255,0,0,0.5)]">
        <h2 className="retro-title text-2xl text-red-600 mb-8 text-center uppercase">MENU DE OPÇÕES</h2>
        
        <div className="space-y-8">
          <div>
            <label className="block text-red-400 mb-4 font-bold terminal-font text-xl">VOLUME DE ÁUDIO</label>
            <input 
              type="range" 
              min="0" 
              max="100" 
              value={settings.volume} 
              onChange={(e) => onUpdateSettings({ ...settings, volume: parseInt(e.target.value) })}
              className="w-full accent-red-600 h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer"
            />
            <div className="text-right text-red-900 terminal-font mt-1">{settings.volume}%</div>
          </div>

          <div className="flex flex-col gap-4">
            <label className="block text-red-400 font-bold terminal-font text-lg">NOME DO SAVE (OPCIONAL)</label>
            <input 
                type="text" 
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                className="w-full bg-gray-900 border border-red-900/50 p-2 text-white terminal-font uppercase"
                placeholder="Ex: Ponto de Controle 1"
            />
            <div className="grid grid-cols-2 gap-4">
                <button 
                onClick={() => onSave(saveName)}
                className="py-3 bg-red-900/40 border-2 border-red-700 hover:bg-red-900 text-white terminal-font font-bold uppercase tracking-widest transition-colors"
                >
                Salvar Jogo
                </button>
                <button 
                onClick={onReset}
                className="py-3 bg-gray-900 border-2 border-gray-700 hover:bg-red-950 hover:border-red-600 text-red-500 terminal-font font-bold uppercase tracking-widest transition-colors"
                >
                Reiniciar
                </button>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="w-full py-4 bg-red-700 hover:bg-red-600 text-white retro-title text-sm shadow-[0_0_15px_rgba(255,0,0,0.3)] mt-4"
          >
            VOLTAR AO PROTOCOLO
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
