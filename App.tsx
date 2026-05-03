
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { GameState, Character, GameLog, CharacterClass, Enemy, StatusEffect, Npc, DiceType, Episode, JournalEntry, CombatTask, InventoryItem } from './types';
import { CHAPTERS, SOUNDS, CLASSES_INFO, ENEMY_POOL, SILICON_ORDER_ENEMIES, CHAPTER_6_MAP, ALLIES_AND_NPCS, LOOT_TABLE, STATUS_TEMPLATES, COMBAT_TASKS_POOL, GET_ITEM } from './constants';
import CharacterCreator from './components/CharacterCreator';
import GameConsole from './components/GameConsole';
import DiceTray from './components/DiceRoller';
import SettingsModal from './components/SettingsModal';
import MapBoard3D from './components/MapBoard3D';
import ChapterSelection from './components/ChapterSelection';
import CharacterCard from './components/CharacterCard';
import CharacterSheet from './components/CharacterSheet';
import ParadoxCharacterView from './components/ParadoxCharacterView';
import WorldMapView from './components/WorldMapView';
import MultiplayerLobby from './components/MultiplayerLobby';
import Journal from './components/Journal';
import MiniatureGallery from './components/MiniatureGallery';
import CombatArena from './components/CombatArena';
import { getNextStoryNode, generateSceneImage, generateSpeech, generateHoloCardImage, generateChapterMapImage, generateWorldMapImage, interactWithNpc, generateCombatVideo, generateMiniatureVideo, generateCombatActionImage } from './services/geminiService';
import { saveImageToDB, getImageFromDB } from './services/indexedDB'; // Importando DB local

// --- MOCK WEBSOCKET FOR DEMONSTRATION ---
class MockWebSocket {
  url: string;
  readyState: number = WebSocket.CONNECTING;
  onopen: ((ev: Event) => any) | null = null;
  onmessage: ((ev: MessageEvent) => any) | null = null;
  onclose: ((ev: CloseEvent) => any) | null = null;
  onerror: ((ev: Event) => any) | null = null;
  
  constructor(url: string) {
    this.url = url;
    setTimeout(() => {
      this.readyState = WebSocket.OPEN;
      this.onopen?.(new Event('open'));
      this.updateLobby();
    }, 500);
  }

  send(data: string) {
    if (this.readyState !== WebSocket.OPEN) return;
    const msg = JSON.parse(data);
    setTimeout(() => {
        switch(msg.type) {
            case 'LOBBY_STATUS_REQUEST': this.updateLobby(); break;
            case 'PLAYER_ACTION':
                const response = { type: 'NARRATIVE_UPDATE', payload: { text: "O servidor processou sua ação... (Simulação)." } };
                this.onmessage?.({ data: JSON.stringify(response) } as MessageEvent);
                break;
            default: break;
        }
    }, 200);
  }

  updateLobby() {
      const urlParams = new URLSearchParams(this.url.split('?')[1]);
      const playerName = urlParams.get('playerName') || 'Desconhecido';
      const isHost = urlParams.get('isHost') === 'true';
      const mockPlayers = [
          { id: 'p1', name: playerName, isHost: isHost, character: null },
          { id: 'p2', name: 'NetRunner_01', isHost: !isHost, character: { name: 'Glitch', class: 'Rogue' } }
      ];
      this.broadcast({ type: 'LOBBY_STATE', payload: { players: mockPlayers } });
  }

  broadcast(msg: any) {
     if (this.onmessage) this.onmessage({ data: JSON.stringify(msg) } as MessageEvent);
  }

  close() {
    this.readyState = WebSocket.CLOSED;
    this.onclose?.(new CloseEvent('close'));
  }
}

const App: React.FC = () => {
  const [state, setState] = useState<GameState>({
    chapter: 1, // Início no Capítulo 1 conforme solicitado
    currentEpisode: 1,
    title: `${CHAPTERS[1].title}: ${CHAPTERS[1].episodes[0].title}`,
    location: CHAPTERS[1].location,
    character: null,
    history: [],
    journal: [],
    isGameOver: false,
    isRolling: false,
    lastRoll: null,
    settings: {
        volume: 70,
        crtEffect: true,
        ambientOn: true,
        voiceEnabled: true
    },
    combat: {
      active: false,
      enemy: null,
      turn: 'player',
      initiativeRolled: false,
      log: [],
      round: 1,
      initiative: { player: 0, enemy: 0 },
      tasks: [],
      metrics: { itemsUsed: 0, hitsTaken: 0, hitsDealt: 0, consecutiveHits: 0 }
    }
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'console' | 'map' | 'journey' | 'cards' | 'sheet' | 'paradox' | 'journal' | 'gallery' | 'combat_arena'>('console');
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [visualFeedback, setVisualFeedback] = useState<'none' | 'shake' | 'flash-red' | 'flash-green'>('none');
  const [enemyAttackAnimation, setEnemyAttackAnimation] = useState<string | null>(null);
  const [playerAnimation, setPlayerAnimation] = useState<string | null>(null);
  const [sidebarMode, setSidebarMode] = useState<'stats' | 'inventory'>('stats');
  
  // Video Generation State (Veo) - Now mainly used for images
  const [combatVideoUrl, setCombatVideoUrl] = useState<string | null>(null);
  const [combatImageUrl, setCombatImageUrl] = useState<string | null>(null); // New state for action image
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  
  // Loot State
  const [lootModalOpen, setLootModalOpen] = useState(false);
  const [droppedItem, setDroppedItem] = useState<InventoryItem | null>(null);

  const [threats, setThreats] = useState<Enemy[]>(Object.values(SILICON_ORDER_ENEMIES));
  const [contacts, setContacts] = useState<Npc[]>(Object.values(ALLIES_AND_NPCS));
  const [selectedBio, setSelectedBio] = useState<Character | Enemy | Npc | null>(null);
  const [generatingCardImages, setGeneratingCardImages] = useState({ player: false, enemy: false });
  // Set para rastrear quais IDs de Bio estão sendo gerados para evitar duplicação
  const [generatingBioImages, setGeneratingBioImages] = useState<Set<string>>(new Set());
  const [isHoloCardGenerationActive, setIsHoloCardGenerationActive] = useState(false);
  const [failedGenerations, setFailedGenerations] = useState<Set<string>>(new Set());
  
  // Estado para controlar o modal de visualização expandida do Card
  const [expandedCardBio, setExpandedCardBio] = useState<Character | Enemy | Npc | null>(null);

  const [chapterImages, setChapterImages] = useState<Record<number, string>>({});
  const [generatingChapterImages, setGeneratingChapterImages] = useState<Set<number>>(new Set());
  const [isWorldMapOpen, setIsWorldMapOpen] = useState(false);
  const [worldMapImageUrl, setWorldMapImageUrl] = useState<string | null>(null);
  const [isGeneratingWorldMap, setIsGeneratingWorldMap] = useState(false);
  
  // Gallery Specific State
  const [galleryImages, setGalleryImages] = useState<Record<string, string>>({});
  const [galleryVideos, setGalleryVideos] = useState<Record<string, string>>({});
  const [generatingGalleryVideos, setGeneratingGalleryVideos] = useState<Set<string>>(new Set());

  const [gameMode, setGameMode] = useState<'singlePlayer' | 'multiplayer' | null>(null);
  const [multiplayerMode, setMultiplayerMode] = useState<'none' | 'lobby' | 'game'>('none');
  const [campaignId, setCampaignId] = useState<string | null>(null);
  const [isHost, setIsHost] = useState(false);
  const [playerName, setPlayerName] = useState<string | null>(null);
  const ws = useRef<any | null>(null); 
  const initialSceneTriggered = useRef(false);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // --- AUDIO SYSTEM REFS ---
  const audioContextRef = useRef<AudioContext | null>(null);
  const bgmRef = useRef<HTMLAudioElement | null>(null);
  const voiceSourceRef = useRef<AudioBufferSourceNode | null>(null); // Ref para controlar a voz atual

  const currentChapterConfig = useMemo(() => CHAPTERS[state.chapter] || CHAPTERS[1], [state.chapter]);
  const currentEpisodeConfig = useMemo(() => currentChapterConfig.episodes[state.currentEpisode - 1] || currentChapterConfig.episodes[0], [state.chapter, state.currentEpisode, currentChapterConfig]);

  // Calculations for Critical HP
  const isPlayerLowHp = state.character && (state.character.hp / state.character.maxHp) <= 0.25;
  const isEnemyLowHp = state.combat.active && state.combat.enemy && (state.combat.enemy.hp / state.combat.enemy.maxHp) <= 0.25;
  const isSceneCritical = isPlayerLowHp || isEnemyLowHp;

  // Calculate Grouped Inventory
  const groupedInventory = useMemo(() => {
    if (!state.character) return {};
    return state.character.inventory.reduce((acc: Record<string, InventoryItem[]>, item: InventoryItem) => {
      const type = item.type || 'misc';
      if (!acc[type]) acc[type] = [];
      acc[type].push(item);
      return acc;
    }, {});
  }, [state.character]);

  // --- AUDIO LOGIC START ---

  // Initialize Audio Context (for TTS/Effects) and BGM Element
  const initAudio = () => {
    // 1. Audio Context for Voices
    if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    if (audioContextRef.current?.state === 'suspended') {
        audioContextRef.current.resume();
    }

    // 2. Background Music Element
    if (!bgmRef.current) {
        bgmRef.current = new Audio();
        bgmRef.current.loop = true;
        // Definir volume inicial
        bgmRef.current.volume = (state.settings.volume / 100) * 0.4; // BGM um pouco mais baixo que SFX
    }
  };

  const stopCurrentVoice = () => {
      if (voiceSourceRef.current) {
          try {
              voiceSourceRef.current.stop();
          } catch (e) {
              // Ignore if already stopped
          }
          voiceSourceRef.current = null;
      }
  };

  const playSFX = (soundUrl: string) => {
    try {
        const audio = new Audio(soundUrl);
        audio.volume = Math.min(1, state.settings.volume / 100);
        audio.play().catch(e => console.warn("SFX Play blocked:", e));
    } catch (e) {
        console.error("Audio error:", e);
    }
  };

  const playDMVoice = async (base64: string) => {
    if (!state.settings.voiceEnabled) return;
    
    // Garantir que o contexto está inicializado
    if (!audioContextRef.current) {
        initAudio();
    }
    
    // Forçar resume caso esteja suspenso (comum em navegadores)
    if (audioContextRef.current?.state === 'suspended') {
        await audioContextRef.current.resume();
    }

    if (!audioContextRef.current) return;

    // Stop previous narration before starting new one
    stopCurrentVoice();

    try {
      const bytes = atob(base64).split('').map(c => c.charCodeAt(0));
      const buffer = audioContextRef.current.createBuffer(1, bytes.length / 2, 24000);
      const data = new Int16Array(new Uint8Array(bytes).buffer);
      const channel = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) channel[i] = data[i] / 32768.0;
      
      const source = audioContextRef.current.createBufferSource();
      source.buffer = buffer;
      const gain = audioContextRef.current.createGain();
      gain.gain.value = Math.min(1, (state.settings.volume / 100) * 1.5); // Boost voice slightly
      source.connect(gain).connect(audioContextRef.current.destination);
      source.start();
      voiceSourceRef.current = source;
    } catch (e) { console.error(e); }
  };

  // Effect: Manage BGM Track and State (Combat vs Ambient)
  useEffect(() => {
      if (!bgmRef.current) return;

      const targetTrack = state.combat.active ? SOUNDS.combat : SOUNDS.ambient;
      
      // Se a faixa mudou
      if (!bgmRef.current.src.includes(targetTrack)) {
          // Pequeno fade out manual simplificado (poderia ser mais complexo)
          const oldVolume = bgmRef.current.volume;
          bgmRef.current.volume = 0;
          
          bgmRef.current.src = targetTrack;
          
          if (state.settings.ambientOn) {
              bgmRef.current.play()
                  .then(() => {
                      // Restore volume
                      bgmRef.current!.volume = (state.settings.volume / 100) * 0.4;
                  })
                  .catch(e => console.log("BGM Autoplay prevented:", e));
          }
      }
  }, [state.combat.active, state.settings.ambientOn]);

  // Effect: Sync Volume changes immediately
  useEffect(() => {
      if (bgmRef.current) {
          const newVolume = (state.settings.volume / 100) * 0.4;
          bgmRef.current.volume = newVolume;

          if (!state.settings.ambientOn) {
              bgmRef.current.pause();
          } else if (bgmRef.current.paused && bgmRef.current.src) {
              bgmRef.current.play().catch(() => {});
          }
      }
  }, [state.settings.volume, state.settings.ambientOn]);

  // --- PERSISTENCE & AUTO-SAVE ---

  const saveGame = (saveName?: string) => {
    try {
      const stateToSave = { ...state, saveName: saveName || 'AutoSave' };
      localStorage.setItem('web1984_save', JSON.stringify(stateToSave));
      
      // Removed saving images to localStorage to prevent QuotaExceededError.
      // Images are now handled via IndexedDB (saveImageToDB) when generated.
      
      if (saveName) alert(`JOGO SALVO COMO: ${saveName}`);
    } catch (e) {
      console.error("Erro ao salvar:", e);
      alert("Erro ao salvar jogo. Limite de armazenamento local excedido?");
    }
  };

  // Auto-Save Effect
  useEffect(() => {
      if (state.character && gameMode === 'singlePlayer') {
          if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
          autoSaveTimerRef.current = setTimeout(() => {
              saveGame();
              console.log("Auto-saved game state.");
          }, 2000); // Debounce save
      }
      return () => { if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current); };
  }, [state.history, state.character, state.combat, state.location]);

  const loadGame = async (savedState?: GameState) => {
     let dataToLoad = savedState;
     if (!dataToLoad) {
         const localData = localStorage.getItem('web1984_save');
         if (localData) dataToLoad = JSON.parse(localData);
     }

     if (dataToLoad) {
         // Migration/Safety check for Journal
         const stateWithJournal = {
             ...dataToLoad,
             journal: dataToLoad.journal || []
         };
         setState(stateWithJournal);
         
         // Restore Images from IndexedDB (Async)
         const savedMap = await getImageFromDB('world_map');
         if (savedMap) setWorldMapImageUrl(savedMap);
         
         // Restore Chapter Images from IndexedDB
         const loadedChapters: Record<number, string> = {};
         for (const ch of Object.values(CHAPTERS)) {
             const img = await getImageFromDB(`chapter_${ch.number}`);
             if (img) loadedChapters[ch.number] = img;
         }
         setChapterImages(loadedChapters);

         // Restore Gallery Images if possible (or let them load on demand)
         // For now we keep what is in state or reload from DB on demand
         
         return true;
     }
     return false;
  };

  const handleContinueGame = async () => {
      if (await loadGame()) {
          setGameMode('singlePlayer');
      } else {
          alert("Nenhum jogo salvo encontrado.");
      }
  };

  // --- END AUDIO LOGIC ---

  const handleGenerateWorldMap = async () => {
      if (isGeneratingWorldMap) return;
      
      // Check DB first
      const cached = await getImageFromDB('world_map');
      if (cached) {
          setWorldMapImageUrl(cached);
          return;
      }

      setIsGeneratingWorldMap(true);
      const url = await generateWorldMapImage();
      if (url) {
          await saveImageToDB('world_map', url);
          setWorldMapImageUrl(url);
      }
      setIsGeneratingWorldMap(false);
  };

  const handleOpenWorldMap = async () => {
      setIsWorldMapOpen(true);
      if (!worldMapImageUrl) {
          handleGenerateWorldMap();
      }
  };

  // New function to handle gallery image generation
  const handleGenerateGalleryImage = async (name: string, description?: string) => {
      if (galleryImages[name] || generatingBioImages.has(name)) return;

      setGeneratingBioImages(prev => new Set(prev).add(name));
      
      // Check DB first
      const cached = await getImageFromDB(name);
      if (cached) {
          setGalleryImages(prev => ({ ...prev, [name]: cached }));
          setGeneratingBioImages(prev => {
              const newSet = new Set(prev);
              newSet.delete(name);
              return newSet;
          });
          return;
      }

      // Generate
      const promptDesc = description || `A fantasy cyberpunk entity named ${name}.`;
      const url = await generateHoloCardImage(name, promptDesc);
      
      if (url) {
          await saveImageToDB(name, url);
          setGalleryImages(prev => ({ ...prev, [name]: url }));
      }

      setGeneratingBioImages(prev => {
          const newSet = new Set(prev);
          newSet.delete(name);
          return newSet;
      });
  };

  const handleGenerateGalleryVideo = async (name: string, description?: string) => {
      if (galleryVideos[name] || generatingGalleryVideos.has(name)) return;

      setGeneratingGalleryVideos(prev => new Set(prev).add(name));
      
      const promptDesc = description || `A fantasy cyberpunk entity named ${name}.`;
      const url = await generateMiniatureVideo(name, promptDesc);
      
      if (url) {
          setGalleryVideos(prev => ({ ...prev, [name]: url }));
      } else {
          // If video failed (e.g. 403), remove from generating set so user can try again or see error state
      }

      setGeneratingGalleryVideos(prev => {
          const newSet = new Set(prev);
          newSet.delete(name);
          return newSet;
      });
  };

  const addJournalEntry = (entry: Omit<JournalEntry, 'id' | 'timestamp'>) => {
      const newEntry: JournalEntry = {
          ...entry,
          id: crypto.randomUUID(),
          timestamp: Date.now()
      };
      setState(prev => ({
          ...prev,
          journal: [newEntry, ...(prev.journal || [])]
      }));
      playSFX(SOUNDS.click); // Sound effect for feedback
  };

  const handleDeleteJournalEntry = (id: string) => {
      setState(prev => ({
          ...prev,
          journal: prev.journal.filter(entry => entry.id !== id)
      }));
  };

  const triggerImageAndVoice = async (text: string) => {
    // Reset previous image immediately to avoid sync mismatch
    setGeneratedImageUrl(null);
    stopCurrentVoice(); // Ensure old voice stops

    const [imageUrl, voiceData] = await Promise.all([
      generateSceneImage(text, currentChapterConfig.title),
      state.settings.voiceEnabled ? generateSpeech(text) : Promise.resolve(null)
    ]);
    
    if (imageUrl) {
        setGeneratedImageUrl(imageUrl);
    } else {
        console.warn("Falha na geração da imagem da cena.");
    }

    if (voiceData) playDMVoice(voiceData);
  };

  const handleInitialScene = async () => {
    if (!state.character || multiplayerMode === 'game') return;
    // Previne execução dupla em StrictMode ou re-renders rápidos
    if (initialSceneTriggered.current || state.history.length > 0) return;
    
    initialSceneTriggered.current = true;
    setIsLoading(true);

    // Registro automático no diário ao iniciar
    addJournalEntry({
        title: `INÍCIO: ${currentChapterConfig.title}`,
        content: `A missão começou em ${currentChapterConfig.location}. \nObjetivo Principal: ${currentEpisodeConfig.objective}`,
        type: 'system',
        tags: ['início', 'missão']
    });

    const story = await getNextStoryNode([], state.character, "Iniciando a campanha no Capítulo 1.", state.chapter, currentEpisodeConfig.title);
    setState(prev => ({ ...prev, history: [{ role: 'dm', text: story, timestamp: Date.now() }] }));
    setIsLoading(false);
    triggerImageAndVoice(story);
  };

  useEffect(() => {
    if (state.character && state.history.length === 0 && gameMode === 'singlePlayer') handleInitialScene();
  }, [state.character, state.chapter, state.currentEpisode, gameMode]);

  // Efeito para gerar imagens dos capítulos quando a aba "JORNADA" é aberta
  useEffect(() => {
      if (viewMode === 'journey') {
          Object.values(CHAPTERS).forEach(async (chapter) => {
              if (!chapterImages[chapter.number] && !generatingChapterImages.has(chapter.number)) {
                  // Check DB First
                  const cached = await getImageFromDB(`chapter_${chapter.number}`);
                  if (cached) {
                      setChapterImages(prev => ({ ...prev, [chapter.number]: cached }));
                      return;
                  }

                  setGeneratingChapterImages(prev => new Set(prev).add(chapter.number));
                  const url = await generateChapterMapImage(chapter.number, chapter.title);
                  if (url) {
                      await saveImageToDB(`chapter_${chapter.number}`, url);
                      setChapterImages(prev => ({ ...prev, [chapter.number]: url }));
                  }
                  setGeneratingChapterImages(prev => {
                      const newSet = new Set(prev);
                      newSet.delete(chapter.number);
                      return newSet;
                  });
              }
          });
      }
  }, [viewMode, chapterImages, generatingChapterImages]);

  // Loot System Logic
  const generateLoot = (enemyData?: Enemy) => {
      let item: InventoryItem | null = null;

      // 1. Tentar drops específicos do inimigo
      if (enemyData && enemyData.drops) {
          for (const drop of enemyData.drops) {
              const roll = Math.random() * 100;
              if (roll <= drop.chance) {
                  item = GET_ITEM(drop.itemName);
                  break; // Para após o primeiro sucesso para não dropar múltiplos (por enquanto)
              }
          }
      }

      // 2. Fallback para tabela global aleatória se nenhum item específico caiu
      if (!item) {
          item = LOOT_TABLE[Math.floor(Math.random() * LOOT_TABLE.length)];
      }

      setDroppedItem(item);
      setLootModalOpen(true);
      playSFX(SOUNDS.success);
      
      setState(prev => {
          if (!prev.character) return prev;
          return {
              ...prev,
              character: {
                  ...prev.character,
                  inventory: [...prev.character.inventory, item!]
              }
          };
      });
  };

  // Status Effects Helper
  const applyStatusEffect = (character: Character, effectTemplate: any): Character => {
      // Verifica se já tem o status para renovar a duração
      const existingEffectIndex = character.statusEffects.findIndex(e => e.name === effectTemplate.name);
      let newEffects = [...character.statusEffects];

      if (existingEffectIndex >= 0) {
          newEffects[existingEffectIndex] = { ...newEffects[existingEffectIndex], duration: effectTemplate.duration };
      } else {
          newEffects.push(effectTemplate);
      }
      
      // Reaplica todos os efeitos para recalcular atributos
      let updatedChar = { ...character, statusEffects: newEffects, attributes: { ...character.baseAttributes } };
      
      newEffects.forEach(eff => {
          updatedChar = eff.effect(updatedChar);
      });

      return updatedChar;
  };

  // Helper para processar dano de status por rodada (DoT)
  const processStatusEffectsTurn = (character: Character): { char: Character, logs: string[] } => {
      let updatedChar = { ...character };
      let logs: string[] = [];
      let activeEffects: StatusEffect[] = [];

      character.statusEffects.forEach(effect => {
          // Processa efeito de início de turno (ex: Dano de Sobrecarga)
          if (effect.onTurnStart) {
              const result = effect.onTurnStart(updatedChar);
              updatedChar = result.char;
              if (result.log) logs.push(result.log);
          }

          // Decrementa duração
          if (effect.duration > 1) {
              activeEffects.push({ ...effect, duration: effect.duration - 1 });
          } else {
              logs.push(`O efeito de ${effect.name} expirou.`);
          }
      });

      // Recalcula atributos com base nos efeitos restantes
      // Reset para baseAttributes para evitar stack infinito
      updatedChar.attributes = { ...updatedChar.baseAttributes };
      activeEffects.forEach(eff => {
          updatedChar = eff.effect(updatedChar);
      });
      updatedChar.statusEffects = activeEffects;

      return { char: updatedChar, logs };
  };

  const handlePlayerAction = async (action: string) => {
    initAudio();
    stopCurrentVoice(); // Immediate stop of previous audio on new action
    
    if (!state.character || isLoading || state.isGameOver) return;
    playSFX(SOUNDS.click);

    const newLogs: GameLog[] = [...state.history, { role: 'player', text: action, timestamp: Date.now() }];
    setState(prev => ({ ...prev, history: newLogs }));
    setIsLoading(true);

    // Check for NPC Interaction Intent
    const lowerAction = action.toLowerCase();
    const talkingToNpc = contacts.find(npc => 
        lowerAction.includes(`falar com ${npc.name.toLowerCase()}`) || 
        lowerAction.includes(`perguntar a ${npc.name.toLowerCase()}`) ||
        lowerAction.includes(`conversa com ${npc.name.toLowerCase()}`)
    );

    let story = "";
    if (talkingToNpc) {
        // Specific NPC Interaction Mode
        story = await interactWithNpc(talkingToNpc, action, newLogs, state.chapter);
    } else {
        // Normal Story Flow
        story = await getNextStoryNode(newLogs, state.character, action, state.chapter, currentEpisodeConfig.title, state.lastRoll || undefined);
    }

    setState(prev => ({ ...prev, history: [...newLogs, { role: 'dm', text: story, timestamp: Date.now() }], lastRoll: null }));
    setIsLoading(false);
    triggerImageAndVoice(story);
  };
  
  // Função para abrir conversa com NPC a partir do menu Bio
  const handleTalkToNpc = (npc: Npc) => {
      const action = `Eu me aproximo de ${npc.name} para conversar.`;
      handlePlayerAction(action);
      setViewMode('console');
  };

  // Função para pedir ajuda a NPC durante o combate
  const handleNpcAssist = (npc: Npc) => {
      if (!state.combat.active || !state.combat.enemy) {
          alert("Só é possível pedir ajuda durante o combate!");
          return;
      }

      // Roll chance logic (Ex: 50% chance of help, based on RNG or affinity)
      const roll = Math.random();
      const success = roll > 0.4; // 60% chance de sucesso
      
      let logMsg = "";
      let newCombatState = { ...state.combat };
      
      if (success) {
          playSFX(SOUNDS.success);
          // Efeito de Ajuda (Dano ou Cura/Buff)
          const damage = Math.floor(Math.random() * 6) + 2;
          if (newCombatState.enemy) {
              newCombatState.enemy.hp -= damage;
              logMsg = `🤝 ${npc.name} entra na batalha e dispara contra o inimigo! Causa ${damage} de dano.`;
              
              if (newCombatState.enemy.hp <= 0) {
                  // Morte do inimigo pelo NPC (mesma lógica de fim de combate)
                  // ... simplificado aqui, idealmente chamaria handleDiceRoll logic ou similar
                  logMsg += " O inimigo foi derrotado pelo aliado!";
                  newCombatState.active = false;
                  setTimeout(() => generateLoot(newCombatState.enemy!), 1500);
                  newCombatState.enemy = null;
              }
          }
      } else {
          playSFX(SOUNDS.fail);
          logMsg = `🚫 ${npc.name} está ocupado com outro inimigo ou não ouviu seu chamado!`;
      }

      const newHistory: GameLog[] = [...state.history, { 
          role: 'combat', 
          text: logMsg, 
          timestamp: Date.now() 
      }];

      setState(prev => ({
          ...prev,
          history: newHistory,
          combat: newCombatState
      }));
  };

  // Função para usar item do inventário
  const handleUseItem = (itemName: string) => {
      playSFX(SOUNDS.use_item);
      let actionText = `[SISTEMA] Jogador utilizou o item: ${itemName}`;
      let newState = { ...state };
      let updatedChar = newState.character ? { ...newState.character } : null; // Clone
      
      if (!updatedChar) return;

      // Lógica de Efeitos de Itens
      if (itemName === 'Cristal de Gás') {
          updatedChar = applyStatusEffect(updatedChar, STATUS_TEMPLATES.SOBRECARGA);
          actionText += `\n⚡ SOBRECARGA ATIVA! (+2 INT, Cuidado com Superaquecimento)`;
      }

      if (itemName === 'Fagulha de Dados') {
        updatedChar.attributes = { ...updatedChar.attributes, sorte: updatedChar.attributes.sorte + 1 };
        actionText += `\n🎲 Sorte aumentada permanentemente!`;
      }

      if (itemName === 'Kit de Reparo Rápido') {
          const heal = Math.floor(Math.random() * 4) + 1;
          const oldHp = updatedChar.hp;
          updatedChar.hp = Math.min(updatedChar.maxHp, updatedChar.hp + heal);
          const actualHeal = updatedChar.hp - oldHp;
          actionText += `\n🔧 Sistema reparado. +${actualHeal} HP.`;
      }

      if (itemName === 'Memória Cache') {
          const restoreAmount = Math.floor(Math.random() * 6) + 1;
          updatedChar.gas = Math.min(100, updatedChar.gas + restoreAmount);
          actionText += `\n🔋 Memória Cache otimizada. +${restoreAmount} PPs restaurados.`;
      }

      if (itemName === 'Núcleo de Energia Estabilizado') {
          updatedChar = applyStatusEffect(updatedChar, STATUS_TEMPLATES.CAMPO_DE_FORCA);
          actionText += `\n🛡️ CAMPO DE FORÇA ATIVO! (+3 CA por 2 rodadas).`;
      }

      if (itemName === 'Firewall Pessoal') {
          // Remove debuffs existentes
          const buffsOnly = updatedChar.statusEffects.filter(e => e.type === 'buff');
          updatedChar.statusEffects = buffsOnly;
          updatedChar = applyStatusEffect(updatedChar, STATUS_TEMPLATES.FIREWALL);
          actionText += `\n🛡️ FIREWALL ATIVO! Debuffs removidos e proteção ativada por 2 rodadas.`;
      }

      if (itemName === 'Chave de Overclock') {
          updatedChar = applyStatusEffect(updatedChar, STATUS_TEMPLATES.OVERCLOCK);
          actionText += `\n⚡ OVERCLOCK INICIADO! +2 DES. Cuidado com picos de energia.`;
      }

      // Veículos e Armas (Exemplo: Equipar/Usar)
      if (itemName.includes('Van Retrô') || itemName.includes('Hoverboard')) {
          actionText += `\n🚗 Veículo ativado! Viagem rápida habilitada.`;
      }

      // Memórias (Cutscenes)
      if (itemName.includes('Chip de Memória')) {
          const content = itemName.includes('A Queda') 
            ? "MEMÓRIA DESBLOQUEADA: Você vê flashes de 1999. Servidores derretendo. Pessoas correndo enquanto o código binário chove do céu..."
            : "MEMÓRIA DESBLOQUEADA: A construção da Cidadela. Milhares de bots trabalhando em uníssono perfeito.";
          
          actionText += `\n${content}`;
          // Adicionar ao Journal
          addJournalEntry({
              title: itemName,
              content: content,
              type: 'clue',
              tags: ['memória', 'lore']
          });
      }

      // Cards Épicos
      if (itemName.includes('Card: O Grande Bull Run') && newState.combat.active && newState.combat.enemy) {
          const dmg = Math.floor(Math.random() * 8) + Math.floor(Math.random() * 8) + Math.floor(Math.random() * 8) + 3; // 3d8+3
          newState.combat.enemy.hp -= dmg;
          actionText += `\n🐂 CARD ÉPICO ATIVADO! Uma manada de touros holográficos atropela o ${newState.combat.enemy.name} causando ${dmg} de dano!`;
          setVisualFeedback('flash-green');
      } else if (itemName.includes('Card: O Grande Bull Run')) {
          actionText += `\n❌ Use este card apenas em combate!`;
          return; // Não consome
      }

      // Atualiza métricas de combate se estiver ativo
      if (newState.combat.active) {
          newState.combat.metrics.itemsUsed += 1;
      }
      
      // Remove o item consumido
      const index = updatedChar.inventory.findIndex(i => i.name === itemName);
      if (index > -1) {
          const newInventory = [...updatedChar.inventory];
          newInventory.splice(index, 1);
          updatedChar.inventory = newInventory;
      }

      setState(prev => ({
          ...prev,
          character: updatedChar,
          history: [...prev.history, { role: 'system', text: actionText, timestamp: Date.now() }],
          combat: newState.combat // Combat logic might have updated HP directly if card used, ensuring immutability next
      }));
  };

  const handleDiceRoll = async (value: number, die: DiceType) => {
    initAudio();
    playSFX(SOUNDS.roll);
    
    const rollText = `*Rolagem ${die.toUpperCase()}: ${value}*`;
    let newHistory: GameLog[] = [...state.history, { role: 'player', text: rollText, timestamp: Date.now() }];
    
    // !!! CRUCIAL FIX: DEEP CLONE FOR STATE IMMUTABILITY !!!
    let currentCombat = { ...state.combat, enemy: state.combat.enemy ? { ...state.combat.enemy } : null, log: [...state.combat.log] };
    let currentCharacter = state.character ? { ...state.character } : null;

    // --- LÓGICA DE INICIATIVA ---
    if (currentCombat.active && !currentCombat.initiativeRolled && die === 'd20' && currentCharacter) {
        // Cálculo de Iniciativa
        const playerInit = value + currentCharacter.initiative;
        const enemyInit = currentCombat.initiative.enemy;
        
        currentCombat.initiative.player = playerInit;
        currentCombat.initiativeRolled = true;
        
        let initLog = `🎲 ROLAGEM DE INICIATIVA!\nVocê: ${value} + ${currentCharacter.initiative} (DES) = ${playerInit}\n${currentCombat.enemy?.name}: ${enemyInit}`;
        
        if (playerInit >= enemyInit) {
            currentCombat.turn = 'player';
            initLog += `\n⚡ VOCÊ AGE PRIMEIRO!`;
        } else {
            currentCombat.turn = 'enemy';
            initLog += `\n⚠️ O INIMIGO É MAIS RÁPIDO!`;
        }
        
        newHistory.push({ role: 'system', text: initLog, timestamp: Date.now() });
        currentCombat.log.push(`Iniciativa: Jogador ${playerInit} vs ${currentCombat.enemy?.name} ${enemyInit}`);
        
        // Se inimigo venceu a iniciativa, ele age imediatamente
        if (currentCombat.turn === 'enemy') {
             setTimeout(() => {
                 setState(prev => ({ ...prev, history: [...prev.history, { role: 'combat', text: `🔴 Turno de ${currentCombat.enemy?.name}! (Role um dado para defesa ou aguarde ação)`, timestamp: Date.now() }] }));
             }, 1000);
        }
    }

    // Lógica de Combate Simplificada para Demonstração
    else if (currentCombat.active && currentCombat.initiativeRolled && currentCombat.enemy && die === 'd20' && currentCharacter) {
        // --- TURNO DO JOGADOR ---
        const statusResult = processStatusEffectsTurn(currentCharacter);
        currentCharacter = statusResult.char;
        statusResult.logs.forEach(log => newHistory.push({ role: 'combat', text: log, timestamp: Date.now() }));

        let actionDescription = "";

        if (value >= currentCombat.enemy.ac) {
            // Acerto
            currentCombat.metrics.hitsDealt++;
            currentCombat.metrics.consecutiveHits++;
            newHistory.push({ role: 'combat', text: `⚔️ Você ACERTOU o ${currentCombat.enemy.name}! (Rolagem: ${value} vs AC ${currentCombat.enemy.ac})`, timestamp: Date.now() });
            
            // Simulação de Dano (d8 fixo + bônus)
            // Verificar arma equipada seria ideal, mas usaremos um valor base + bônus
            const damage = Math.floor(Math.random() * 8) + 1 + 2; 
            currentCombat.enemy.hp -= damage; // Modifica a cópia
            
            newHistory.push({ role: 'combat', text: `💥 Dano causado: ${damage}. HP Inimigo: ${currentCombat.enemy.hp}/${currentCombat.enemy.maxHp}`, timestamp: Date.now() });
            currentCombat.log.push(`JOGADOR ataca: ACERTO (Rolagem ${value}) -> ${damage} dano.`);
            actionDescription = `The hero ${currentCharacter.name} strikes the enemy ${currentCombat.enemy.name} with a powerful attack, dealing massive damage. Sparks fly.`;

            // TRIGGER GEMINI NANO BANANA (IMAGE GENERATION) ON SUCCESSFUL HIT
            if (!isGeneratingVideo) {
               setIsGeneratingVideo(true);
               generateCombatActionImage(
                   currentCharacter.name, 
                   currentCombat.enemy.name, 
                   "powerful attack hit"
                )
                   .then(url => {
                       if (url) setCombatImageUrl(url);
                       setIsGeneratingVideo(false);
                   })
                   .catch(() => setIsGeneratingVideo(false));
               setViewMode('combat_arena');
            }

            // Checar morte do inimigo
            if (currentCombat.enemy.hp <= 0) {
                 const deadEnemy = { ...currentCombat.enemy }; // Captura referência do inimigo para loot
                 newHistory.push({ role: 'system', text: `💀 ${currentCombat.enemy.name} foi derrotado!`, timestamp: Date.now() });
                 currentCombat.log.push(`INIMIGO DERROTADO: ${currentCombat.enemy.name}`);
                 
                 // Verificar Tarefas de Combate
                 const completedTasks = currentCombat.tasks.filter(t => t.status === 'pending' && t.condition(currentCombat));
                 if (completedTasks.length > 0) {
                     completedTasks.forEach(task => {
                         newHistory.push({ role: 'system', text: `🏆 TAREFA CONCLUÍDA: ${task.description} (+${task.rewardXP} XP)`, timestamp: Date.now() });
                         if (task.rewardItem && currentCharacter) {
                             const reward = GET_ITEM(task.rewardItem);
                             currentCharacter.inventory.push(reward);
                             newHistory.push({ role: 'system', text: `🎁 Bônus: ${reward.name} adicionado ao inventário.`, timestamp: Date.now() });
                         }
                     });
                 }

                 currentCombat.active = false;
                 currentCombat.enemy = null;
                 setTimeout(() => generateLoot(deadEnemy), 1500); // Passa o inimigo morto para calcular drops específicos
            }
        } else {
            // Erro
            currentCombat.metrics.consecutiveHits = 0;
            newHistory.push({ role: 'combat', text: `💨 Você ERROU o ataque contra ${currentCombat.enemy.name}. (Rolagem: ${value} vs AC ${currentCombat.enemy.ac})`, timestamp: Date.now() });
            currentCombat.log.push(`JOGADOR ataca: ERRO (Rolagem ${value})`);
            actionDescription = `The hero ${currentCharacter.name} tries to attack but misses the agile enemy ${currentCombat.enemy.name}.`;
            
            // Generate Miss Image
            if (!isGeneratingVideo) {
               setIsGeneratingVideo(true);
               generateCombatActionImage(
                   currentCharacter.name, 
                   currentCombat.enemy.name, 
                   "attack miss, dodge"
                )
                   .then(url => {
                       if (url) setCombatImageUrl(url);
                       setIsGeneratingVideo(false);
                   })
                   .catch(() => setIsGeneratingVideo(false));
            }
        }

        // --- TURNO DO INIMIGO (Contra-ataque se vivo) ---
        if (currentCombat.active && currentCombat.enemy) {
            const enemy = currentCombat.enemy;
            let enemyAction = "ataca";
            let shouldAttack = true;
            
            // 1. Redução de Cooldowns
            if (enemy.specialAbilities) {
                enemy.specialAbilities.forEach(ab => {
                    if (ab.currentCooldown > 0) ab.currentCooldown--;
                });
            }

            // 2. Reverter Buff de Defesa
            if ((enemy as any).isDefending) {
                 enemy.ac -= 2;
                 (enemy as any).isDefending = false;
                 newHistory.push({ role: 'combat', text: `🛡️ A defesa evasiva do Golem expirou.`, timestamp: Date.now() });
            }

            const hpPercent = enemy.hp / enemy.maxHp;

            // 3. Habilidades Especiais
            if (enemy.name === 'Verme de Dados' && hpPercent < 0.5 && Math.random() < 0.3) {
                 const ability = enemy.specialAbilities?.find(a => a.name === "Consumo de Memória");
                 if (ability && ability.currentCooldown === 0) {
                     const result = ability.effect(currentCharacter, enemy);
                     currentCharacter = result.updatedChar;
                     ability.currentCooldown = ability.cooldown + 1;
                     newHistory.push({ role: 'combat', text: `🧠 ${result.log}`, timestamp: Date.now() });
                     currentCombat.log.push(`INIMIGO usa: Consumo de Memória.`);
                     shouldAttack = false;
                 }
            } else if (enemy.name === 'O Rug Puller' && Math.random() < 0.3) {
                 // Exemplo de habilidade do novo monstro
                 newHistory.push({ role: 'combat', text: `👻 O Rug Puller tenta desaparecer nas sombras!`, timestamp: Date.now() });
                 // Lógica simplificada de invisibilidade (apenas texto por enquanto)
            }

            // 4. Defesa do Golem
            if (enemy.name === 'Golem de Silício') {
                const defenseAbility = enemy.specialAbilities?.find(a => a.name === 'Defesa Evasiva');
                if (defenseAbility && defenseAbility.currentCooldown === 0 && currentCombat.metrics.consecutiveHits > 0) {
                    enemy.ac += 2;
                    defenseAbility.currentCooldown = defenseAbility.cooldown + 1;
                    (enemy as any).isDefending = true;
                    newHistory.push({ role: 'combat', text: `🛡️ Golem ativa DEFESA EVASIVA! CA aumentada para ${enemy.ac}.`, timestamp: Date.now() });
                    currentCombat.log.push(`INIMIGO usa: Defesa Evasiva.`);
                    shouldAttack = false;
                } else {
                     setEnemyAttackAnimation("animate-golem-smash");
                     setTimeout(() => setEnemyAttackAnimation(null), 1000);
                }
            } else if (enemy.name === 'Verme de Dados') {
                 setEnemyAttackAnimation("animate-worm-bite");
                 setTimeout(() => setEnemyAttackAnimation(null), 1000);
            } else {
                 setVisualFeedback('shake');
                 setTimeout(() => setVisualFeedback('none'), 500);
            }

            // Ataque Normal
            if (shouldAttack) {
                const enemyRoll = Math.floor(Math.random() * 20) + 1 + enemy.attackBonus;
                if (enemyRoll >= currentCharacter.ac) {
                    const dmg = Math.floor(Math.random() * enemy.damageDie) + 1;
                    currentCharacter.hp -= dmg; // Modifica a cópia
                    currentCombat.metrics.hitsTaken++;
                    currentCombat.metrics.consecutiveHits = 0;
                    
                    newHistory.push({ role: 'combat', text: `🩸 O ${enemy.name} te acerta! Dano: ${dmg}.`, timestamp: Date.now() });
                    currentCombat.log.push(`INIMIGO ataca: ACERTO -> ${dmg} dano.`);
                    
                    setPlayerAnimation("animate-damage-glitch");
                    setTimeout(() => setPlayerAnimation(null), 600);

                    if (enemy.name === 'Verme de Dados' && Math.random() < 0.25) {
                        currentCharacter = applyStatusEffect(currentCharacter, STATUS_TEMPLATES.BURNOUT);
                        newHistory.push({ role: 'combat', text: `⚠️ STATUS APLICADO: Burnout!`, timestamp: Date.now() });
                        currentCombat.log.push(`EFEITO: Burnout aplicado.`);
                    }
                    
                    // Generate Enemy Attack Image
                    if (!isGeneratingVideo) { // Reuse flag
                       setIsGeneratingVideo(true);
                       generateCombatActionImage(
                           enemy.name,
                           currentCharacter.name, 
                           "enemy attacking player violently"
                        )
                           .then(url => {
                               if (url) setCombatImageUrl(url);
                               setIsGeneratingVideo(false);
                           })
                           .catch(() => setIsGeneratingVideo(false));
                    }

                } else {
                    newHistory.push({ role: 'combat', text: `🛡️ O ${enemy.name} errou o ataque. (Rolagem: ${enemyRoll} vs AC ${currentCharacter.ac})`, timestamp: Date.now() });
                    currentCombat.log.push(`INIMIGO ataca: ERRO (Rolagem ${enemyRoll}).`);
                }
            }
        }

        currentCombat.round++;
    }

    // STATE UPDATE COM CÓPIAS PROFUNDAS PARA GARANTIR RE-RENDER DA BARRA DE VIDA
    setState(prev => ({ 
        ...prev, 
        lastRoll: value, 
        isRolling: false,
        history: newHistory, 
        combat: currentCombat, // Novo objeto combat com novo objeto enemy
        character: currentCharacter || prev.character // Novo objeto character
    }));
    
    // Narrativa Gemini
    if (!currentCombat.active && state.character && !isLoading && !state.isGameOver) {
        setIsLoading(true);
        const story = await getNextStoryNode(
            newHistory, 
            state.character, 
            `[SISTEMA] O jogador rolou ${die} e obteve o resultado: ${value}.`, 
            state.chapter, 
            currentEpisodeConfig.title, 
            value
        );
        
        setState(prev => ({ 
            ...prev, 
            history: [...newHistory, { role: 'dm', text: story, timestamp: Date.now() }], 
            lastRoll: null 
        }));
        setIsLoading(false);
        triggerImageAndVoice(story);
    }
  };

  const startCombatEncounter = () => {
      // Exemplo de função para iniciar combate (pode ser chamada por evento do Gemini ou botão de debug)
      const enemy = ENEMY_POOL[Math.floor(Math.random() * ENEMY_POOL.length)];
      
      // Ensure image generation for enemy starts immediately
      if (!enemy.holoCardImage) {
          generateCardImageForBio(enemy);
      }

      // Simula Iniciativa do Inimigo
      const enemyInitRoll = Math.floor(Math.random() * 20) + 1; // + Dex modifier (simplificado)
      
      // Gerar Tarefas
      const tasks: CombatTask[] = [];
      const numTasks = Math.floor(Math.random() * 2) + 1; // 1 ou 2 tarefas
      for (let i = 0; i < numTasks; i++) {
          const taskTemplate = COMBAT_TASKS_POOL[Math.floor(Math.random() * COMBAT_TASKS_POOL.length)];
          tasks.push(taskTemplate(`task_${Date.now()}_${i}`));
      }

      setState(prev => ({
          ...prev,
          combat: {
              active: true,
              enemy: { ...enemy }, // Clone para não alterar o original
              turn: 'player', // Default, muda apos iniciativa
              initiativeRolled: false, // Flag para pedir rolagem
              log: [],
              round: 1,
              initiative: { player: 0, enemy: enemyInitRoll },
              tasks: tasks,
              metrics: { itemsUsed: 0, hitsTaken: 0, hitsDealt: 0, consecutiveHits: 0 }
          },
          history: [...prev.history, { role: 'system', text: `⚔️ COMBATE INICIADO: ${enemy.name} apareceu! Prepare-se para rolar Iniciativa (d20).`, timestamp: Date.now() }]
      }));
      // Reset Video - but keep if already generated for this enemy type? No, new combat.
      setCombatVideoUrl(null);
      // Change to Arena View
      setViewMode('combat_arena');
  };

  const handleCharacterCreated = (char: Character, userPhoto?: string) => {
    initAudio();
    // Exemplo: Adicionar Status 'Lag' inicial para teste visual
    const initialStatus: StatusEffect[] = [];
    // initialStatus.push({ name: 'Lag', duration: 3, type: 'debuff', effect: (c) => c }); // Uncomment to test visual
    
    setState(prev => ({ ...prev, character: { ...char, statusEffects: initialStatus } }));
    setSelectedBio(char);
    // Dispara geração da imagem do card do jogador imediatamente
    // Se userPhoto existir, passamos ela como referência
    if (!char.holoCardImage || userPhoto) {
        generateCardImageForBio(char, userPhoto);
    }
  };

  // Função centralizada para gerar imagem de Card com suporte a IndexedDB
  // Agora aceita uma imagem de referência opcional
  const generateCardImageForBio = async (entity: Character | Enemy | Npc, referenceImage?: string) => {
      // 1. Verifica se já está gerando para evitar duplicidade
      if (generatingBioImages.has(entity.name)) return;

      // 2. Verifica se a imagem já existe no estado atual (memória) - SOMENTE SE não for um upload novo
      if (!referenceImage && entity.holoCardImage && !entity.holoCardImage.includes("缺席")) return;

      // 3. Tenta recuperar do Banco de Dados Local (IndexedDB) - SOMENTE SE não for um upload novo (queremos forçar geração se o usuário upou foto)
      if (!referenceImage) {
        const cachedImage = await getImageFromDB(entity.name);
        if (cachedImage) {
            console.log(`Imagem carregada do DB para: ${entity.name}`);
            updateEntityImage(entity, cachedImage);
            return;
        }
      }
      
      // 4. Se não existe no DB ou é uma nova geração com foto, gera com Gemini API
      setGeneratingBioImages(prev => new Set(prev).add(entity.name));
      
      let description = '';
      if ('class' in entity) description = `${entity.class} fantasy cyberpunk warrior`;
      else if ('role' in entity) description = `${entity.role} NPC`;
      else description = entity.description;

      const url = await generateHoloCardImage(entity.name, description, referenceImage);
      
      if (url) {
          // 5. Salva no DB para futuro uso
          await saveImageToDB(entity.name, url);
          updateEntityImage(entity, url);
      }
      
      setGeneratingBioImages(prev => {
          const newSet = new Set(prev);
          newSet.delete(entity.name);
          return newSet;
      });
  };

  const updateEntityImage = (entity: Character | Enemy | Npc, url: string) => {
      if ('class' in entity) {
           setState(prev => prev.character ? ({ ...prev, character: { ...prev.character, holoCardImage: url } }) : prev);
           if (selectedBio?.name === entity.name) setSelectedBio(prev => prev ? ({ ...prev, holoCardImage: url }) : null);
           // Atualiza o expandedCardBio se ele for o mesmo que está sendo gerado
           if (expandedCardBio?.name === entity.name) setExpandedCardBio(prev => prev ? ({ ...prev, holoCardImage: url }) : null);
      } else if ('maxHp' in entity) {
           setThreats(prev => prev.map(t => t.name === entity.name ? { ...t, holoCardImage: url } : t));
           if (expandedCardBio?.name === entity.name) setExpandedCardBio(prev => prev ? ({ ...prev, holoCardImage: url }) : null);
           // Fix: update combat enemy state if it matches
           setState(prev => prev.combat.enemy?.name === entity.name ? 
                { ...prev, combat: { ...prev.combat, enemy: { ...prev.combat.enemy!, holoCardImage: url } } } : prev
           );
      } else {
           setContacts(prev => prev.map(c => c.name === entity.name ? { ...c, holoCardImage: url } : c));
           if (expandedCardBio?.name === entity.name) setExpandedCardBio(prev => prev ? ({ ...prev, holoCardImage: url }) : null);
      }
  };

  const handleBioSelect = (data: Character | Enemy | Npc) => {
      setSelectedBio(data);
      // Sempre tenta gerar/carregar se não tiver imagem
      if (!data.holoCardImage) {
          generateCardImageForBio(data);
      }
  };
  
  // Função auxiliar para abrir o modal de Card
  const handleOpenCard = (data: Character | Enemy | Npc) => {
      setExpandedCardBio(data);
      // Garante que a imagem comece a gerar se não existir
      if (!data.holoCardImage) {
          generateCardImageForBio(data);
      }
  };

  if (gameMode === null) {
    const hasSave = localStorage.getItem('web1984_save');
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[#0a0505] py-12">
        <div className="text-center mb-12">
          <h1 className="retro-title text-4xl md:text-7xl text-red-600 mb-2 flicker">WEB 1984</h1>
          <p className="terminal-font text-red-900 tracking-[0.4em] text-lg font-bold uppercase italic">WEB3 WASTELAND</p>
        </div>
        <div className="flex flex-col gap-6 w-full max-w-md">
          {hasSave && (
              <button onClick={handleContinueGame} className="py-6 px-12 bg-amber-700 hover:bg-amber-600 text-white retro-title text-xl transition-all shadow-[0_0_30px_rgba(255,191,0,0.4)] animate-pulse">CONTINUAR JOGO</button>
          )}
          <button onClick={() => setGameMode('singlePlayer')} className="py-6 px-12 bg-red-700 hover:bg-red-600 text-white retro-title text-xl transition-all shadow-[0_0_30px_rgba(255,0,0,0.4)]">NOVO JOGO</button>
          <button onClick={() => setGameMode('multiplayer')} className="py-6 px-12 bg-black border-2 border-red-950 text-red-900 terminal-font text-2xl uppercase tracking-[0.3em] hover:text-red-500 hover:border-red-700 transition-all shadow-lg">MULTIPLAYER</button>
        </div>
      </div>
    );
  }

  // ... (rest of render logic remains similar, ensuring image generation calls use IndexedDB)
  // ...
  
  return (
    // ... JSX similar to previous but ensures correct loading states
    <div className={`min-h-screen flex flex-col md:flex-row bg-[#080404] overflow-hidden transition-all ${visualFeedback === 'shake' ? 'animate-shake' : ''}`}>
      {/* Settings Modal */}
      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        settings={state.settings}
        onUpdateSettings={(s) => setState(prev => ({ ...prev, settings: s }))}
        onReset={() => {
            if(confirm("Reiniciar todo o progresso?")) {
                localStorage.removeItem('web1984_save');
                window.location.reload();
            }
        }}
        onSave={(name) => { saveGame(name); setIsSettingsOpen(false); }}
      />

      {/* Character Creator Overlay */}
      {!state.character && gameMode === 'singlePlayer' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/95 p-4 overflow-y-auto">
             <CharacterCreator onCreated={handleCharacterCreated} onLoad={(s) => { setState(s); }} />
        </div>
      )}

      {/* Expanded Card Modal */}
      {expandedCardBio && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 animate-fadeIn" onClick={() => setExpandedCardBio(null)}>
              <div onClick={(e) => e.stopPropagation()}>
                  <CharacterCard data={expandedCardBio} isGenerating={generatingBioImages.has(expandedCardBio.name)} />
              </div>
          </div>
      )}

      {/* Multiplayer Lobby Overlay */}
      {gameMode === 'multiplayer' && multiplayerMode === 'lobby' && (
          <div className="absolute inset-0 z-50 bg-[#0a0505]">
              <MultiplayerLobby 
                  onStartHosting={(host, camp) => {
                      setPlayerName(host);
                      setIsHost(true);
                      setCampaignId(camp); // In real app, generate ID
                      // Connect WS
                      ws.current = new MockWebSocket(`ws://mock?playerName=${host}&isHost=true`);
                      ws.current.onmessage = (ev: MessageEvent) => {
                          const msg = JSON.parse(ev.data);
                          if (msg.type === 'LOBBY_STATE') { /* Update local state if needed */ }
                      };
                  }}
                  onJoinCampaign={(player, code) => {
                      setPlayerName(player);
                      setIsHost(false);
                      setCampaignId(code);
                      // Connect WS
                      ws.current = new MockWebSocket(`ws://mock?playerName=${player}&isHost=false`);
                  }}
                  onStartGame={() => {
                      setMultiplayerMode('game');
                      // Broadcast start
                  }}
                  campaignId={campaignId}
                  playerName={playerName}
                  isHost={isHost}
                  sendWebSocketMessage={(t, p) => ws.current?.send(JSON.stringify({ type: t, payload: p }))}
                  onCharacterCreated={handleCharacterCreated}
                  currentCharacter={state.character}
                  isConnected={!!ws.current}
              />
          </div>
      )}

      {/* World Map Overlay */}
      {isWorldMapOpen && (
          <WorldMapView 
             imageUrl={worldMapImageUrl} 
             isLoading={isGeneratingWorldMap} 
             onClose={() => setIsWorldMapOpen(false)}
             onRetry={handleGenerateWorldMap}
          />
      )}

      {/* HUD DE COMBATE */}
      {state.combat.active && state.combat.enemy && viewMode !== 'combat_arena' && (
            <div className={`absolute top-20 right-8 z-50 pointer-events-none transition-all duration-300 ${enemyAttackAnimation || ''}`}>
                <div className="relative w-40">
                    <div className="bg-red-950/80 border-2 border-red-600 p-2 rounded-lg shadow-lg mb-2">
                        <div className="flex justify-between items-center mb-1">
                            <span className="text-[10px] text-red-100 font-bold uppercase truncate">{state.combat.enemy.name}</span>
                            <span className="text-[10px] text-red-500 font-bold">{state.combat.enemy.hp}/{state.combat.enemy.maxHp}</span>
                        </div>
                        <div className="w-full h-2 bg-black rounded-full overflow-hidden">
                            <div className="h-full bg-red-600 transition-all duration-300" style={{ width: `${(state.combat.enemy.hp / state.combat.enemy.maxHp) * 100}%` }} />
                        </div>
                    </div>
                    {/* Floating Damage Text (Simulated) */}
                    {visualFeedback === 'flash-red' && (
                        <div className="absolute top-0 right-0 text-red-500 font-bold text-2xl animate-bounce">-HP</div>
                    )}
                </div>
            </div>
      )}

      <div className="w-full md:w-80 p-6 bg-[#0c0606] border-r border-red-950 flex flex-col gap-4 overflow-y-auto max-h-screen relative z-10 shadow-2xl">
        {/* Sidebar content ... */}
        {state.character && (
        <div className="space-y-4">
          <div className="flex justify-between items-end border-b border-red-900/30 pb-1">
             <h1 className="terminal-font text-red-800 text-xs tracking-widest uppercase font-bold">BIO_DATA & INVENTÁRIO</h1>
             <span className="text-[10px] text-red-900 font-bold uppercase">LVL {state.character.level}</span>
          </div>
          
          <div className="p-4 bg-[#1a0a0a] border-2 border-red-900 rounded shadow-[inset_0_0_20px_rgba(0,0,0,0.8)] text-red-100 flex flex-col h-[26rem]">
            {/* ... Stats & Inventory ... */}
            <div className="text-xl terminal-font font-bold uppercase truncate mb-1 border-b border-red-900/40 pb-1">{state.character.name}</div>
            
            {/* TABS STATUS / INVENTÁRIO */}
            <div className="flex gap-1 mb-4 border-b border-red-900/20 pb-2">
                <button onClick={() => setSidebarMode('stats')} className={`flex-1 text-[10px] font-bold uppercase py-1.5 transition-all ${sidebarMode === 'stats' ? 'bg-red-800 text-white shadow-[0_0_10px_rgba(255,0,0,0.4)]' : 'text-red-900 hover:text-red-600 bg-black/40'}`}>STATUS</button>
                <button onClick={() => setSidebarMode('inventory')} className={`flex-1 text-[10px] font-bold uppercase py-1.5 transition-all ${sidebarMode === 'inventory' ? 'bg-red-800 text-white shadow-[0_0_10px_rgba(255,0,0,0.4)]' : 'text-red-900 hover:text-red-600 bg-black/40'}`}>INVENTÁRIO</button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar">
                {sidebarMode === 'stats' ? (
                    <div className="space-y-4">
                        <StatBar label="PV (PONTOS DE VIDA)" current={state.character.hp} max={state.character.maxHp} color={state.character.hp <= state.character.maxHp * 0.25 ? "bg-red-600 animate-pulse" : "bg-red-800"} />
                        <StatBar label="RECURSO" current={state.character.gas} max={100} color="bg-cyan-900" />
                        <div className="grid grid-cols-2 gap-2 mt-4">
                            {Object.entries(state.character.attributes).map(([attr, val]) => (
                                <div key={attr} className="flex flex-col items-center bg-black/60 border border-red-950 p-2 rounded">
                                    <span className="text-[8px] text-red-900 font-bold uppercase">{attr.slice(0, 3)}</span>
                                    <span className="text-xl text-red-500 terminal-font">{val}</span>
                                </div>
                            ))}
                        </div>
                        <div className="mt-4 pt-2 border-t border-red-900/30">
                            <span className="text-[9px] text-red-700 font-bold uppercase block mb-1">EFEITOS ATIVOS:</span>
                            {state.character.statusEffects.length === 0 ? (
                                <span className="text-[10px] text-gray-600 italic">Nenhum efeito ativo.</span>
                            ) : (
                                <div className="space-y-2">
                                    {state.character.statusEffects.map((effect, idx) => (
                                        <div key={idx} className={`text-[10px] px-2 py-1.5 rounded flex justify-between items-center border ${effect.type === 'buff' ? 'bg-green-900/20 text-green-400 border-green-900/50' : 'bg-red-900/20 text-red-400 border-red-900/50'}`}>
                                            <div className="flex items-center gap-2">
                                                <span className="text-lg">{effect.type === 'buff' ? '⚡' : '💀'}</span>
                                                <div className="flex flex-col">
                                                    <span className="font-bold">{effect.name}</span>
                                                    {effect.description && <span className="text-[8px] opacity-70">{effect.description}</span>}
                                                </div>
                                            </div>
                                            <span className="font-bold bg-black/40 px-1 rounded">{effect.duration}r</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {state.character.inventory.length === 0 ? (
                            <div className="text-center text-red-900/40 py-10 terminal-font text-xs uppercase italic">Mochila Vazia</div>
                        ) : (
                            Object.entries(groupedInventory).map(([category, items]) => (
                                <div key={category}>
                                    <h4 className="text-[9px] text-red-600 font-bold uppercase tracking-widest border-b border-red-900/20 mb-2 pb-1">{category}</h4>
                                    <div className="space-y-2">
                                        {(items as InventoryItem[]).map((item) => (
                                            <div key={item.id} className="bg-black/40 border border-red-900/30 p-2 rounded flex flex-col group hover:border-red-600 transition-colors">
                                                <div className="flex justify-between items-center">
                                                    <span className="terminal-font text-sm text-red-400 group-hover:text-red-100 uppercase">{item.name}</span>
                                                    {(item.type === 'consumable' || item.type === 'epic_card' || item.type === 'memory' || item.type === 'vehicle') && (
                                                        <button 
                                                            onClick={() => handleUseItem(item.name)}
                                                            className="text-[8px] bg-red-700 hover:bg-red-500 text-white px-2 py-0.5 rounded uppercase font-bold"
                                                        >
                                                            USAR
                                                        </button>
                                                    )}
                                                </div>
                                                {item.description && (
                                                    <span className="text-[8px] text-gray-500 mt-1 italic leading-tight">{item.description}</span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
          </div>
        </div>
        )}

        <div className="mt-auto pt-4">
          <DiceTray onRoll={handleDiceRoll} isRolling={state.isRolling} />
          {!state.combat.active && (
              <button onClick={startCombatEncounter} className="w-full mt-2 text-[10px] bg-red-950/20 text-red-900 hover:text-red-500 uppercase font-bold py-1 border border-red-900/10">Simular Encontro de Combate</button>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col p-4 md:p-8 relative">
        <header className="mb-4 flex justify-between items-start z-20">
            <div className="flex flex-col">
                <h2 className="retro-title text-red-600 text-lg md:text-xl uppercase tracking-tighter shadow-black drop-shadow-lg">{state.title}</h2>
                {state.combat.active && state.combat.tasks.length > 0 && (
                    <div className="mt-2 bg-black/60 border border-amber-500/30 p-2 rounded max-w-md animate-slide-down">
                        <span className="text-[10px] text-amber-500 font-bold uppercase block mb-1">OBJETIVOS TÁTICOS:</span>
                        {state.combat.tasks.filter(t => t.status === 'pending').map(task => (
                            <div key={task.id} className="text-xs text-amber-200 flex items-center gap-2">
                                <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse"></span>
                                {task.description} <span className="text-amber-700">({task.rewardXP} XP)</span>
                            </div>
                        ))}
                    </div>
                )}
                <div className="flex gap-4 mt-6 flex-wrap">
                   <TabButton active={viewMode === 'console'} onClick={() => setViewMode('console')} label="NARRATIVA" />
                   <TabButton active={viewMode === 'map'} onClick={() => setViewMode('map')} label="CENA" />
                   <TabButton active={viewMode === 'journey'} onClick={() => setViewMode('journey')} label="JORNADA" />
                   <TabButton active={viewMode === 'cards'} onClick={() => setViewMode('cards')} label="CARDS" />
                   <TabButton active={viewMode === 'sheet'} onClick={() => setViewMode('sheet')} label="BIODATA" />
                   <TabButton active={viewMode === 'journal'} onClick={() => setViewMode('journal')} label="DIÁRIO" />
                   <TabButton active={viewMode === 'gallery'} onClick={() => setViewMode('gallery')} label="GALERIA 3D" />
                   <TabButton active={viewMode === 'combat_arena'} onClick={() => setViewMode('combat_arena')} label="ARENA" />
                </div>
            </div>
            
            <div className="flex flex-col items-end gap-2">
                <button onClick={() => setIsSettingsOpen(true)} className="px-5 py-2 border-2 border-red-950 text-red-900 hover:text-red-500 terminal-font text-xs uppercase font-bold bg-black shadow-lg transition-all">SISTEMA</button>
            </div>
        </header>

        {/* ... HUD de Combate ... */}

        <div className="flex-1 relative overflow-hidden bg-black/40 rounded-lg border-2 border-red-950 shadow-2xl">
          {viewMode === 'console' && <GameConsole logs={state.history} onAction={handlePlayerAction} isLoading={isLoading} />}
          {viewMode === 'map' && state.character && <MapBoard3D chapter={currentChapterConfig} currentLocation={state.location} sceneImage={generatedImageUrl || currentChapterConfig.mapImage} characterClass={state.character.class} isCritical={isSceneCritical} />}
          {viewMode === 'journey' && <ChapterSelection onSelectEpisode={(c, e) => setState(prev => ({ ...prev, chapter: c, currentEpisode: e.number, title: `${CHAPTERS[c].title}: ${e.title}` }))} chapterImages={chapterImages} generatingChapterImages={generatingChapterImages} onOpenWorldMap={handleOpenWorldMap} />}
          {viewMode === 'cards' && state.character && <div className="w-full h-full flex items-center justify-center p-8"><CharacterCard data={state.character} isGenerating={generatingBioImages.has(state.character.name)} /></div>}
          {viewMode === 'journal' && <Journal entries={state.journal || []} onAddEntry={addJournalEntry} onDeleteEntry={handleDeleteJournalEntry} />}
          {viewMode === 'gallery' && state.character && (
              <MiniatureGallery 
                  characterClass={state.character.class} 
                  images={galleryImages}
                  videos={galleryVideos}
                  onGenerateImage={handleGenerateGalleryImage}
                  onGenerateVideo={handleGenerateGalleryVideo}
                  onViewCard={(name, type) => {
                      if (type === 'hero' && state.character) {
                          handleOpenCard(state.character);
                      } else {
                          const enemy = threats.find(t => t.name === name);
                          if (enemy) handleOpenCard(enemy);
                      }
                  }}
                  generatingImageSet={generatingBioImages}
                  generatingVideoSet={generatingGalleryVideos}
              />
          )}
          {viewMode === 'combat_arena' && state.character && (
              <CombatArena 
                  combatState={state.combat} 
                  character={state.character} 
                  combatImage={combatImageUrl} 
                  isVideoLoading={isGeneratingVideo} 
                  playerAnimation={playerAnimation}
                  contacts={contacts}
                  onTalkToNpc={handleTalkToNpc}
                  onNpcAssist={handleNpcAssist}
              />
          )}
          {viewMode === 'sheet' && state.character && (
            <div className="w-full h-full flex gap-8 p-8 bg-[url('https://www.transparenttextures.com/patterns/asfalt-light.png')] bg-repeat">
                {/* ... Sheet Content ... */}
                <div className="w-1/3 bg-black/50 border border-white/10 p-4 rounded-lg overflow-y-auto custom-scrollbar">
                    <BioListSection title="Equipe" items={[state.character]} onSelect={handleBioSelect} selectedName={selectedBio?.name} />
                    <BioListSection title="Ameaças" items={threats} onSelect={handleBioSelect} selectedName={selectedBio?.name} />
                    <BioListSection 
                        title="Contatos" 
                        items={contacts} 
                        onSelect={handleBioSelect} 
                        selectedName={selectedBio?.name} 
                        onInteract={handleTalkToNpc}
                    />
                </div>
                <div className="w-2/3 flex items-center justify-center">
                    {selectedBio && (
                        <CharacterSheet 
                            data={selectedBio} 
                            isGenerating={generatingBioImages.has(selectedBio.name)} 
                            onExpand={() => handleOpenCard(selectedBio)}
                        />
                    )}
                </div>
            </div>
          )}
        </div>

        <footer className="mt-4 text-[9px] text-red-950 flex justify-between terminal-font tracking-[0.4em] font-bold uppercase opacity-60">
            <span>OBJ: {currentEpisodeConfig.objective}</span>
            <span>WESTLAND PROTOCOL v1.9.8.4 - CAPÍTULO {state.chapter}</span>
        </footer>
      </div>
    </div>
  );
};

// ... BioListSection, StatBar, TabButton ...
const BioListSection = ({ 
  title, 
  items, 
  onSelect, 
  selectedName, 
  onInteract 
}: { 
  title: string; 
  items: any[]; 
  onSelect: (item: any) => void; 
  selectedName?: string; 
  onInteract?: (item: any) => void; 
}) => (
    <div className="mb-6">
        <h3 className="terminal-font text-xl text-red-600 border-b-2 border-red-900/50 pb-2 mb-3 uppercase tracking-widest">{title}</h3>
        <div className="space-y-2">
            {(items || []).map((item: any) => (
                <div key={item.name} className="flex gap-2">
                    <button onClick={() => onSelect(item)} className={`flex-1 text-left p-2 rounded transition-colors terminal-font ${selectedName === item.name ? 'bg-amber-600/30 text-amber-300' : 'bg-gray-900/50 hover:bg-gray-800/70 text-gray-400'}`}>
                        {item.name}
                    </button>
                    {onInteract && item.role && (
                        <button 
                            onClick={() => onInteract(item)}
                            className="p-2 bg-blue-900/30 text-blue-400 hover:bg-blue-800/50 border border-blue-900/50 rounded"
                            title="Conversar"
                        >
                            💬
                        </button>
                    )}
                </div>
            ))}
        </div>
    </div>
);

const StatBar = ({ label, current, max, color }: any) => (
  <div>
    <div className="flex justify-between text-[10px] mb-1 font-bold uppercase tracking-widest text-red-900">
        <span>{label}</span>
        <span>{current}/{max}</span>
    </div>
    <div className="w-full bg-black h-1.5 rounded-sm overflow-hidden border border-red-950/30">
      <div className={`h-full transition-all duration-1000 ${color}`} style={{ width: `${Math.max(0, (current / max) * 100)}%` }} />
    </div>
  </div>
);

const TabButton = ({ active, onClick, label }: any) => (
  <button onClick={onClick} className={`px-8 py-2 text-[11px] terminal-font border-2 transition-all font-bold tracking-widest uppercase ${active ? 'bg-red-900/30 border-red-600 text-red-500 shadow-[0_0_20px_rgba(255,0,0,0.2)]' : 'border-red-950 text-red-950 hover:text-red-700 hover:border-red-900'}`}>
    {label}
  </button>
);

export default App;
