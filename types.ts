
export enum CharacterClass {
  DEVELOPER = 'Developer',
  VALIDATOR = 'Validator',
  DEGEN = 'Degen',
  PROTOCOL_ARCHITECT = 'Protocol Architect',
  ONCHAIN_JOURNALIST = 'On-chain Journalist',
  GOVERNANCE_STRATEGIST = 'Governance Strategist',
  VAULT_RUNNER = 'Vault Runner',
  BARD = 'Bard',
  BARBARIAN = 'Barbarian',
  ROGUE = 'Rogue',
  WIZARD = 'Wizard',
  PALADIN = 'Paladin',
  RANGER = 'Ranger'
}

export type DiceType = 'd4' | 'd6' | 'd8' | 'd10' | 'd12' | 'd20' | 'd100';

export interface StatusEffect {
  name: string;
  duration: number; // rounds
  type: 'debuff' | 'buff';
  description?: string;
  effect: (char: Character) => Character;
  onTurnStart?: (char: Character) => { char: Character; log?: string }; // Para DoT (Damage over Time)
}

export interface EnemyAction {
  name: string;
  description: string;
  attackBonus?: number;
  damage?: string;
  dc?: number;
  saveType?: keyof CharacterAttributes;
}

export interface EnemyDrop {
  itemName: string;
  chance: number; // 0 a 100 (%)
}

export interface Enemy {
  name: string;
  hp: number;
  maxHp: number;
  ac: number;
  attackBonus: number;
  damageDie: number;
  description: string;
  xpValue: number;
  behaviorType: 'aggressive' | 'tactical' | 'sneaky';
  actions: EnemyAction[];
  drops?: EnemyDrop[]; // Tabela de loot específica
  cardImage?: string;
  holoCardImage?: string;
  height?: string;
  weight?: string;
  alignment?: string;
  specialAbilities?: {
    name: string;
    description: string;
    cooldown: number;
    currentCooldown: number;
    useCondition: (char: Character, enemy: Enemy) => boolean;
    effect: (char: Character, enemy: Enemy) => { updatedChar: Character; updatedEnemy: Enemy; log: string };
  }[];
}

export interface Npc {
  name: string;
  description: string;
  cardImage?: string;
  holoCardImage?: string;
  age?: number;
  height?: string;
  weight?: string;
  alignment?: string;
  role: 'Ally' | 'Neutral' | 'Vendor';
}

export interface CombatTask {
  id: string;
  description: string;
  rewardXP: number;
  rewardItem?: string;
  condition: (combatState: CombatState, playerAction?: string) => boolean;
  status: 'pending' | 'completed' | 'failed';
}

export interface CombatMetrics {
  itemsUsed: number;
  hitsTaken: number;
  hitsDealt: number;
  consecutiveHits: number;
}

export interface CombatState {
  active: boolean;
  enemy: Enemy | null;
  turn: 'player' | 'enemy';
  initiativeRolled: boolean;
  log: string[];
  round: number;
  initiative: { player: number; enemy: number };
  tasks: CombatTask[];
  metrics: CombatMetrics;
}

export interface CharacterAttributes {
  forca: number;
  destreza: number;
  constituicao: number;
  inteligencia: number;
  sabedoria: number;
  carisma: number;
  sorte: number;
}

export interface InventoryItem {
  id: string;
  name: string;
  type: 'consumable' | 'equipment' | 'misc' | 'quest' | 'vehicle' | 'weapon' | 'epic_card' | 'memory';
  description: string;
  quantity: number;
  effectDescription?: string; // Para mostrar o que faz ao usar
}

export interface Character {
  name: string;
  class: CharacterClass;
  gender: 'masculino' | 'feminino';
  hp: number;
  maxHp: number;
  ac: number;
  proficiencyBonus: number;
  initiative: number;
  tokens: number;
  gas: number;
  xp: number;
  level: number;
  inventory: InventoryItem[];
  statusEffects: StatusEffect[];
  baseAttributes: CharacterAttributes;
  attributes: CharacterAttributes;
  pericias: string[];
  background: string;
  dilemaMoral: number; // -100 to 100
  position: string; // ID da localização no mapa
  cardImage?: string;
  holoCardImage?: string;
  age?: number;
  height?: string;
  weight?: string;
  alignment?: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  timestamp: number;
  type: 'manual' | 'system' | 'quest' | 'clue';
  tags?: string[];
}

export interface GameLog {
  role: 'dm' | 'player' | 'system' | 'combat';
  text: string;
  timestamp: number;
  audioData?: string;
}

export interface GameSettings {
  volume: number;
  crtEffect: boolean;
  ambientOn: boolean;
  voiceEnabled: boolean;
}

export interface Episode {
  number: number;
  title: string;
  objective: string;
}

export interface ChapterConfig {
  number: number;
  title: string;
  location: string;
  mapImage: string;
  objective: string;
  episodes: Episode[];
}

export interface GameState {
  chapter: number;
  currentEpisode: number;
  title:string;
  location: string;
  character: Character | null;
  history: GameLog[];
  journal: JournalEntry[];
  isGameOver: boolean;
  isRolling: boolean;
  lastRoll: number | null;
  settings: GameSettings;
  combat: CombatState;
}
