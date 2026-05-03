
import { CharacterClass, ChapterConfig, Enemy, Npc, StatusEffect, CombatTask, InventoryItem } from './types';

// --- STATUS EFFECTS TEMPLATES ---

export const STATUS_TEMPLATES = {
  SOBRECARGA: {
    name: 'Sobrecarga',
    duration: 3,
    type: 'buff' as const,
    description: '+2 INT, -1 HP por rodada (Superaquecimento).',
    effect: (char: any) => ({
      ...char,
      attributes: {
        ...char.attributes,
        inteligencia: char.attributes.inteligencia + 2
      }
    }),
    onTurnStart: (char: any) => ({
      char: { ...char, hp: Math.max(0, char.hp - 1) },
      log: `🔥 ${char.name} sofre 1 de dano por superaquecimento (Sobrecarga).`
    })
  },
  OVERCLOCK: {
    name: 'Overclock',
    duration: 3,
    type: 'buff' as const,
    description: '+2 DES. Instável: 10% chance de dano.',
    effect: (char: any) => ({
      ...char,
      attributes: {
        ...char.attributes,
        destreza: char.attributes.destreza + 2
      }
    }),
    onTurnStart: (char: any) => {
      const unstable = Math.random() < 0.1; // 10% chance
      if (unstable) {
        const dmg = Math.floor(Math.random() * 4) + 1; // 1d4
        return { 
          char: { ...char, hp: Math.max(0, char.hp - dmg) }, 
          log: `⚡ Instabilidade do Overclock! ${char.name} sofre ${dmg} de dano de energia.` 
        };
      }
      return { char, log: null };
    }
  },
  FIREWALL: {
    name: 'Firewall Ativo',
    duration: 2,
    type: 'buff' as const,
    description: 'Previne a aplicação de debuffs.',
    effect: (char: any) => char // O efeito real é lógico na aplicação de novos status
  },
  BURNOUT: {
    name: 'Burnout',
    duration: 2,
    type: 'debuff' as const,
    description: '-1 em todos os atributos.',
    effect: (char: any) => ({
      ...char,
      attributes: {
        forca: Math.max(1, char.attributes.forca - 1),
        destreza: Math.max(1, char.attributes.destreza - 1),
        constituicao: Math.max(1, char.attributes.constituicao - 1),
        inteligencia: Math.max(1, char.attributes.inteligencia - 1),
        sabedoria: Math.max(1, char.attributes.sabedoria - 1),
        carisma: Math.max(1, char.attributes.carisma - 1),
        sorte: Math.max(1, char.attributes.sorte - 1),
      }
    })
  },
  CAMPO_DE_FORCA: {
    name: 'Campo de Força',
    duration: 2,
    type: 'buff' as const,
    description: '+3 CA (Energia Estabilizada).',
    effect: (char: any) => ({
      ...char,
      ac: char.ac + 3
    })
  },
  RANSOM_LOCK: {
    name: 'Encriptado (Ransom)',
    duration: 2,
    type: 'debuff' as const,
    description: 'Impedido de usar itens ou habilidades especiais.',
    effect: (char: any) => ({ ...char }) // Efeito lógico tratado no componente de combate
  },
  TRANCE_VECNA: {
    name: 'Transe do Relógio',
    duration: 2,
    type: 'debuff' as const,
    description: 'Você ouve as badaladas. Paralisado e vulnerável a dano psíquico.',
    effect: (char: any) => ({ ...char, ac: char.ac - 2 }) 
  }
};

// --- ITEMS DATABASE (EXPANDIDO) ---
const ITEMS_DB: Record<string, Omit<InventoryItem, 'id' | 'quantity'>> = {
    // Consumíveis Básicos
    "Poção Pequena": { name: "Poção Pequena", type: "consumable", description: "Recupera uma pequena quantidade de HP." },
    "Poção de Liquidez": { name: "Poção de Liquidez", type: "consumable", description: "Restaura fluidez aos seus movimentos." },
    "Cristal de Gás": { name: "Cristal de Gás", type: "consumable", description: "Aumenta temporariamente a energia de processamento (Sobrecarga)." },
    "Fagulha de Dados": { name: "Fagulha de Dados", type: "consumable", description: "Um fragmento de código volátil que pode alterar o destino (+1 Sorte)." },
    "Kit de Reparo Rápido": { name: "Kit de Reparo Rápido", type: "consumable", description: "Ferramentas de emergência. Restaura 1d4 HP." },
    "Memória Cache": { name: "Memória Cache", type: "consumable", description: "Restaura 1d6 de PPs (Pontos de Processamento)." },
    "Núcleo de Energia Estabilizado": { name: "Núcleo de Energia Estabilizado", type: "consumable", description: "Gera um Campo de Força (+3 CA) por 2 rodadas." },
    "Poção de Descriptografia": { name: "Poção de Descriptografia", type: "consumable", description: "Cura status de bloqueio ou paralisia (Ransomware)." },
    "Firewall Pessoal": { name: "Firewall Pessoal", type: "consumable", description: "Cria uma barreira temporária contra debuffs." },
    "Chave de Overclock": { name: "Chave de Overclock", type: "consumable", description: "Aumenta reflexos drasticamente (+2 DES), mas causa instabilidade no sistema." },
    
    // Equipamentos & Itens de Quest
    "Lanterna de Ether": { name: "Lanterna de Ether", type: "equipment", description: "Ilumina o caminho no abismo digital." },
    "Óculos de Visão Noturna": { name: "Óculos de Visão Noturna", type: "equipment", description: "Permite enxergar no escuro através de lidar." },
    "Fragmento de Código Corrompido": { name: "Fragmento de Código Corrompido", type: "misc", description: "Um pedaço de dados instável." },
    "Token Queimado": { name: "Token Queimado", type: "misc", description: "Moeda digital inutilizável, relíquia de um crash passado." },
    "Relíquia Descentralizada": { name: "Relíquia Descentralizada", type: "quest", description: "Um artefato raro da era da Web Livre." },
    "Ledger Antigo": { name: "Ledger Antigo", type: "quest", description: "Contém registros de transações esquecidas." },
    "Chave Privada Enferrujada": { name: "Chave Privada Enferrujada", type: "quest", description: "Pode abrir algum cofre digital antigo." },
    "Bateria de Node": { name: "Bateria de Node", type: "misc", description: "Fonte de energia pesada e confiável." },
    "Disco Rígido Encriptado": { name: "Disco Rígido Encriptado", type: "misc", description: "Dados protegidos por criptografia militar." },
    "Amuleto White Hat": { name: "Amuleto White Hat", type: "equipment", description: "Concede resistência contra ataques necróticos/vírus." },

    // ARTEFATOS LENDÁRIOS (VECNA DROPS)
    "Olho do Admin": { name: "Olho do Admin", type: "equipment", description: "Um implante ocular cibernético antigo. Permite ver o código fonte da realidade (+5 Percepção, +2 Ataque)." },
    "Manopla do Gênesis": { name: "Manopla do Gênesis", type: "weapon", description: "Uma mão mecânica dourada capaz de reescrever blocos. Dano Necrótico massivo (3d8)." },

    // NOVOS: Veículos (Ampliam inventário ou dão status passivo)
    "Van Retrô 1984": { name: "Van Retrô 1984", type: "vehicle", description: "Um veículo blindado com radar de longo alcance. Permite viagem rápida entre nós." },
    "Hoverboard Descentralizado": { name: "Hoverboard Descentralizado", type: "vehicle", description: "Prancha flutuante movida a magnetismo. Aumenta a Destreza em +1." },
    "Moto de Luz TR-ON": { name: "Moto de Luz TR-ON", type: "vehicle", description: "Deixa um rastro de parede de fogo. Alta velocidade." },

    // NOVOS: Armas (Aumentam dano ou acerto)
    "Espada do Genesis": { name: "Espada do Genesis", type: "weapon", description: "A primeira lâmina forjada no bloco zero. +2 Dano." },
    "Rifle de Pixels": { name: "Rifle de Pixels", type: "weapon", description: "Dispara feixes de luz comprimida. Alcance longo." },
    "Mangual do Mouse": { name: "Mangual do Mouse", type: "weapon", description: "Um mouse antigo preso a uma corrente de dados. Dano contundente." },
    "Teclado de Titânio": { name: "Teclado de Titânio", type: "weapon", description: "Durável o suficiente para esmagar bugs físicos." },
    "Martelo Quebra-Senha": { name: "Martelo Quebra-Senha", type: "weapon", description: "Bônus contra construtos e barreiras. Dano massivo (Brute Force)." },
    "Adaga de Backdoor": { name: "Adaga de Backdoor", type: "weapon", description: "Ignora CA se atacar pelas costas." },

    // NOVOS: Cards Épicos (Invocação de Efeitos de Cena)
    "Card: O Grande Bull Run": { name: "Card: O Grande Bull Run", type: "epic_card", description: "INVOCAÇÃO: Uma manada de touros holográficos atropela os inimigos. Dano massivo em área.", effectDescription: "Causa 3d8 de dano a todos os inimigos." },
    "Card: Inverno Cripto": { name: "Card: Inverno Cripto", type: "epic_card", description: "INVOCAÇÃO: Congela o campo de batalha. Inimigos perdem o próximo turno.", effectDescription: "Congela inimigo por 1 rodada." },
    "Card: O Fork da Realidade": { name: "Card: O Fork da Realidade", type: "epic_card", description: "INVOCAÇÃO: Divide a linha do tempo. Restaura 50% do HP do jogador.", effectDescription: "Cura 50% do HP total." },
    "Card: O Firewall Divino": { name: "Card: O Firewall Divino", type: "epic_card", description: "INVOCAÇÃO: Uma muralha de fogo sagrado protege o usuário.", effectDescription: "+5 CA e dano de fogo a quem atacar corpo-a-corpo." },

    // NOVOS: Memórias (Cutscenes/Lore)
    "Chip de Memória: A Queda": { name: "Chip de Memória: A Queda", type: "memory", description: "Um registro visual do dia em que a internet parou em 1999." },
    "Chip de Memória: O Primeiro Nó": { name: "Chip de Memória: O Primeiro Nó", type: "memory", description: "Mostra a construção da Cidadela Imutável." }
};

export const GET_ITEM = (name: string): InventoryItem => ({
    id: crypto.randomUUID(),
    quantity: 1,
    ...ITEMS_DB[name] || { name, type: 'misc', description: 'Item desconhecido.' }
});

// --- COMBAT TASKS POOL ---

export const COMBAT_TASKS_POOL: ((idPrefix: string) => CombatTask)[] = [
  (id) => ({
    id: `${id}_no_items`,
    description: "Vença sem usar itens",
    rewardXP: 50,
    rewardItem: "Poção Pequena",
    status: 'pending',
    condition: (state) => state.metrics.itemsUsed === 0
  }),
  (id) => ({
    id: `${id}_combo`,
    description: "Acerte 3 vezes seguidas",
    rewardXP: 100,
    status: 'pending',
    condition: (state) => state.metrics.consecutiveHits >= 3
  }),
  (id) => ({
    id: `${id}_untouchable`,
    description: "Não sofra dano por 2 rodadas",
    rewardXP: 150,
    status: 'pending',
    condition: (state) => state.round >= 3 && state.metrics.hitsTaken === 0
  }),
  (id) => ({
    id: `${id}_finish_fast`,
    description: "Vença em menos de 5 rodadas",
    rewardXP: 75,
    status: 'pending',
    condition: (state) => state.round < 5
  })
];

export const CHAPTERS: Record<number, ChapterConfig> = {
  1: { 
    number: 1, 
    title: "A Origem do Código - A Semente", 
    location: "Garagem de Inovação, Vale do Glitch", 
    mapImage: "", 
    objective: "Lançar a Prova de Conceito e sobreviver ao primeiro contato com a Entidade.",
    episodes: [
      { number: 1, title: "O Chamado do Grimório Digital", objective: "Decifrar um whitepaper enigmático que promete uma nova realidade." },
      { number: 2, title: "A Prova de Conceito", objective: "Construir um protótipo funcional com recursos limitados." },
      { number: 3, title: "Buscando o Patrono", objective: "Convencer um investidor arcano a financiar o projeto." },
      { number: 4, title: "O Primeiro Ritual", objective: "Subir o código inicial para a rede etérea sem ser detectado pelos Sentinelas." },
      { number: 5, title: "A Ameaça do Clone Sombrio", objective: "Impedir que uma corporação copie e centralize seu protocolo." },
      { number: 6, title: "A Invasão do Devorador DeFi", objective: "Fechar uma vulnerabilidade explorada por uma entidade do abismo." },
      { number: 7, title: "A Defesa do Portal", objective: "Proteger o único ponto de acesso ao seu DApp de um ataque massivo." },
      { number: 8, title: "O Resgate da 'Fortis et Stabilis'", objective: "Recuperar o controle do contrato de governança após um ataque." }
    ]
  },
  2: { 
    number: 2, 
    title: "A Guilda e o Caos", 
    location: "Fóruns Obscuros e Cidadelas de Chat", 
    mapImage: "", 
    objective: "Construir uma guilda leal enquanto navega pela desinformação.",
    episodes: [
      { number: 1, title: "A Dádiva dos Tokens", objective: "Distribuir poder para os primeiros apoiadores sem atrair Goblins de Loot." },
      { number: 2, title: "Guerra Psíquica", objective: "Vencer uma campanha de ilusões contra um culto rival." },
      { number: 3, title: "A Traição do Guardião", objective: "Identificar e banir um moderador que foi corrompido pela Sombra." },
      { number: 4, title: "O Dilema da Verdade", objective: "Decidir se expõe uma falha arcana que pode destruir a confiança." },
      { number: 5, title: "Aliança com o Conselho DAO", objective: "Formar uma parceria estratégica com uma poderosa organização autônoma." },
      { number: 6, title: "Explorando a Wasteland", objective: "Buscar aliados em cantos esquecidos da rede descentralizada." },
      { number: 7, title: "Decifrando a Economia Rúnica", objective: "Projetar um modelo sustentável que alinhe os incentivos de todos." },
      { number: 8, title: "A Batalha pelo Fluxo", objective: "Atrair mana (liquidez) para sua estrutura antes que a magia seque." }
    ]
  },
  3: { 
    number: 3, 
    title: "A Ascensão da Fortaleza", 
    location: "A Cidadela Imutável", 
    mapImage: "", 
    objective: "Solidificar o protocolo contra ameaças internas e externas.",
    episodes: [
      { number: 1, title: "Arquitetura Arcana", objective: "Projetar o coração do sistema para ser inquebrável." },
      { number: 2, title: "O Labirinto de Testes", objective: "Encontrar e banir demônios (bugs) em um plano simulado." },
      { number: 3, title: "O Olhar do Observador", objective: "Passar por uma rigorosa inspeção de uma entidade de segurança." },
      { number: 4, title: "A Sombra do Censor", objective: "Resistir à pressão de um Império para implementar um controle secreto." },
      { number: 5, title: "A Ponte entre Mundos", objective: "Construir uma conexão segura com outros planos de existência (chains)." },
      { number: 6, title: "O Julgamento", objective: "Defender a lei do seu protocolo em um tribunal cósmico." },
      { number: 7, title: "O Inverno da Magia", objective: "Manter o projeto vivo durante uma era de escassez brutal." },
      { number: 8, title: "A Convergência", objective: "Executar o lançamento final sem permitir a entrada de caos." }
    ]
  },
  4: { 
    number: 4, 
    title: "O Abismo Espelhado", 
    location: "O Lado Invertido da Rede", 
    mapImage: "", 
    objective: "Enfrentar as consequências sombrias do seu próprio código.",
    episodes: [
      { number: 1, title: "Ecos na Escuridão", objective: "Investigar anomalias que desafiam a lógica." },
      { number: 2, title: "Descida às Trevas", objective: "Entrar em uma versão corrompida e sombria do seu próprio reino." },
      { number: 3, title: "Fantasmas da Máquina", objective: "Lutar contra resíduos de transações antigas que ganharam vida." },
      { number: 4, title: "A Aranha da Teia Central", objective: "Destruir uma entidade que tece controle sobre a liberdade." },
      { number: 5, title: "O Passado Assombrado", objective: "Lidar com decisões antigas que retornaram como maldições." },
      { number: 6, title: "O Pacto Maldito", objective: "Corrigir um mecanismo que está alimentando o mal." },
      { number: 7, title: "Resgate das Almas Perdidas", objective: "Trazer de volta usuários presos na dimensão sombria." },
      { number: 8, title: "Selando a Fenda", objective: "Fechar o portal entre as realidades antes que elas colidam." }
    ]
  },
  5: { 
    number: 5, 
    title: "A Tirania da Ordem", 
    location: "A Metrópole de Aço", 
    mapImage: "", 
    objective: "Superar as barreiras do mundo antigo para alcançar a liberdade.",
    episodes: [
      { number: 1, title: "O Desafio dos Titãs", objective: "Traduzir o valor da magia para seres que só entendem ouro." },
      { number: 2, title: "O Labirinto Burocrático", objective: "Obter permissão de guardiões antigos e lentos." },
      { number: 3, title: "Derrubando Muralhas", objective: "Integrar seu sistema com fortalezas antigas que resistem à mudança." },
      { number: 4, title: "A Busca por Recursos", objective: "Garantir suprimentos em um mundo hostil." },
      { number: 5, title: "A Revolta dos Servos", objective: "Convencer os trabalhadores da rede a não cederem ao controle tirânico." },
      { number: 6, title: "Lei Arcana vs Lei de Aço", objective: "Resolver uma disputa onde a magia e a espada entram em conflito." },
      { number: 7, title: "A Aliança dos Exilados", objective: "Provar que seu sistema serve aos esquecidos." },
      { number: 8, title: "O Êxodo", objective: "Tornar o protocolo tão livre que nenhum rei possa controlá-lo." }
    ]
  },
  6: { 
    number: 6, 
    title: "O Paradoxo do Consenso", 
    location: "O Núcleo da Existência", 
    mapImage: "", 
    objective: "Enfrentar o Arquilich final e garantir a liberdade eterna.",
    episodes: [
        { number: 1, title: "A Fratura na Realidade", objective: "Investigar um erro que está desfazendo o tempo." },
        { number: 2, title: "O Sussurro da Mente Coletiva", objective: "Resistir à influência psíquica de uma entidade controladora." },
        { number: 3, title: "A Purificação", objective: "Expurgar a corrupção do código sagrado." },
        { number: 4, title: "O Guardião do Portão", objective: "Derrotar uma sentinela que impede o acesso à verdade." },
        { number: 5, title: "A Ponte do Destino", objective: "Atravessar um caminho lógico que ameaça dividir o mundo." },
        { number: 6, title: "O Sacrifício Necessário", objective: "Tomar uma decisão difícil para salvar o futuro." },
        { number: 7, title: "A Singularidade", objective: "Canalizar um poder anômalo para reescrever as regras do universo." },
        { number: 8, title: "A Batalha Contra o Arquilich", objective: "Impedir que o tirano torne seu controle permanente e imutável." }
    ]
  }
};

export const CHAPTER_6_MAP = {
  progression: ['entrance', 'bridge', 'sanctuary', 'core'],
  locations: {
    entrance: { id: 'entrance', name: 'Borda do Abismo', top: '90%', left: '30%' },
    bridge: { id: 'bridge', name: 'Ponte do Paradoxo', top: '60%', left: '50%' },
    sanctuary: { id: 'sanctuary', name: 'Santuário Proibido', top: '45%', left: '25%' },
    core: { id: 'core', name: 'Núcleo Primordial', top: '25%', left: '50%' },
  }
};

export const LOOT_TABLE: InventoryItem[] = [
  GET_ITEM("Fragmento de Código Corrompido"),
  GET_ITEM("Token Queimado"),
  GET_ITEM("Relíquia Descentralizada"),
  GET_ITEM("Poção de Liquidez"),
  GET_ITEM("Ledger Antigo"),
  GET_ITEM("Chave Privada Enferrujada"),
  GET_ITEM("Cristal de Gás"),
  GET_ITEM("Pergaminho de Smart Contract"),
  GET_ITEM("Bateria de Node"),
  GET_ITEM("Disco Rígido Encriptado"),
  GET_ITEM("Fagulha de Dados"),
  GET_ITEM("Kit de Reparo Rápido"),
  GET_ITEM("Memória Cache"),
  GET_ITEM("Núcleo de Energia Estabilizado"),
  GET_ITEM("Firewall Pessoal"),
  GET_ITEM("Chave de Overclock"),
  GET_ITEM("Espada do Genesis"), // Raro
  GET_ITEM("Hoverboard Descentralizado"), // Raro
  GET_ITEM("Card: Inverno Cripto"), // Muito Raro
  GET_ITEM("Chip de Memória: A Queda"), // Lore
  GET_ITEM("Poção de Descriptografia"),
  GET_ITEM("Martelo Quebra-Senha"),
  GET_ITEM("Amuleto White Hat"),
  GET_ITEM("Olho do Admin"), // Lendário
  GET_ITEM("Manopla do Gênesis") // Lendário
];

// ... (CRYPT_HEROES remain same) ...
export const CRYPT_HEROES = {
  [CharacterClass.BARBARIAN]: {
    masculino: {
      name: "Kron, o Quebrador de Correntes",
      background: "Exilado das Terras de Aço. Sua fúria é alimentada pela opressão que sofreu. Ele busca destruir as estruturas que aprisionam seu povo.",
      dilemaMoral: "Resolver conflitos com destruição total, arriscando ferir inocentes no processo.",
      cardImage: "https://i.imgur.com/dK0mJ1P.jpeg",
      age: 28, height: "1,98m", weight: "110kg", alignment: "Caótico Neutro"
    },
    feminino: {
      name: "Holga, a Valquíria",
      background: "Uma guerreira que rejeitou o destino imposto pelos deuses da ordem. Ela luta para forjar seu próprio caminho com sangue e aço.",
      dilemaMoral: "Sua busca por liberdade pessoal pode colocar seus aliados em perigo mortal.",
      cardImage: "https://i.imgur.com/mJ2t2eA.jpeg",
      age: 27, height: "1,85m", weight: "95kg", alignment: "Caótico Neutro"
    }
  },
  [CharacterClass.BARD]: {
    masculino: {
      name: "Edgin, o Trovador",
      background: "Um contador de histórias que conhece as canções antigas de poder. Ele usa sua música para manipular a trama da realidade.",
      dilemaMoral: "Usar mentiras reconfortantes ou verdades dolorosas para inspirar seus seguidores?",
      cardImage: "https://i.imgur.com/4qJ8P9B.jpeg",
      age: 35, height: "1,80m", weight: "75kg", alignment: "Caótico Bom"
    },
    feminino: {
      name: "Elara, a Voz da Rebelião",
      background: "Sua voz carrega a frequência da mudança. Ela inspira multidões a se levantarem contra a tirania.",
      dilemaMoral: "Incitar uma revolução violenta ou buscar uma mudança pacífica, mas lenta?",
      cardImage: "https://i.imgur.com/oV7eK1H.jpeg",
      age: 32, height: "1,72m", weight: "65kg", alignment: "Caótico Bom"
    }
  },
  [CharacterClass.WIZARD]: {
    masculino: {
      name: "Alatar, o Arquimago",
      background: "Um estudioso das artes proibidas. Ele vê o código do universo e o manipula com precisão cirúrgica.",
      dilemaMoral: "Buscar conhecimento proibido que pode corromper sua alma ou permanecer na ignorância segura?",
      cardImage: "https://i.imgur.com/2sW9lWf.jpeg",
      age: 120, height: "1,78m", weight: "70kg", alignment: "Leal Neutro"
    },
    feminino: {
      name: "Alara, a Vidente",
      background: "Ela enxerga através das camadas da realidade. Seus feitiços são equações matemáticas que dobram o espaço.",
      dilemaMoral: "Alterar o destino para salvar vidas ou permitir que o fluxo natural siga seu curso trágico?",
      cardImage: "https://i.imgur.com/bJ0eQ3D.jpeg",
      age: 115, height: "1,70m", weight: "62kg", alignment: "Leal Neutro"
    }
  },
  [CharacterClass.ROGUE]: {
    masculino: {
      name: "Zev, a Sombra",
      background: "Mestre em se mover sem ser visto. Ele rouba segredos dos poderosos e os vende para quem paga mais... ou para quem precisa.",
      dilemaMoral: "Lucrar com o caos ou ajudar a restaurar a ordem sem receber crédito?",
      cardImage: "https://i.imgur.com/lZ7s8dM.jpeg",
      age: 25, height: "1,75m", weight: "72kg", alignment: "Neutro"
    },
    feminino: {
      name: "Nyx, a Lâmina Noturna",
      background: "Uma assassina treinada por uma seita esquecida. Ela busca redenção por um passado sangrento.",
      dilemaMoral: "Eliminar um tirano antes que ele cause mal ou dar a ele um julgamento justo?",
      cardImage: "https://i.imgur.com/aQ8bS9C.jpeg",
      age: 24, height: "1,68m", weight: "60kg", alignment: "Neutro"
    }
  },
  [CharacterClass.PALADIN]: {
     masculino: {
      name: "Seraphiel, o Cruzado",
      background: "Um cavaleiro sagrado jurado a proteger a luz. Sua armadura brilha com a pureza de sua convicção.",
      dilemaMoral: "Seguir a lei ao pé da letra ou fazer o que é moralmente certo, mesmo que seja ilegal?",
      cardImage: "https://i.imgur.com/eO3fT1P.jpeg",
      age: 42, height: "1,90m", weight: "98kg", alignment: "Leal Bom"
    },
    feminino: {
      name: "Seraphina, a Guardiã",
      background: "Uma defensora dos fracos. Seu escudo é uma barreira impenetrável contra as trevas.",
      dilemaMoral: "Sacrificar-se para salvar um, ou recuar para lutar outro dia e salvar muitos?",
      cardImage: "https://i.imgur.com/pP7hY6G.jpeg",
      age: 39, height: "1,82m", weight: "85kg", alignment: "Leal Bom"
    }
  },
  [CharacterClass.RANGER]: {
    masculino: {
      name: "Orion, o Caçador",
      background: "Ele caminha entre os mundos, caçando bestas que escaparam das fendas dimensionais.",
      dilemaMoral: "Caçar um monstro que pode ser senciente ou eliminá-lo por precaução?",
      cardImage: "https://i.imgur.com/rN5uL7B.jpeg",
      age: 31, height: "1,83m", weight: "80kg", alignment: "Neutro Bom"
    },
    feminino: {
      name: "Artemis, a Rastreadora",
      background: "Conhecedora das trilhas antigas. Ela guia os perdidos através da floresta digital.",
      dilemaMoral: "Proteger um segredo natural perigoso ou compartilhá-lo para o progresso da civilização?",
      cardImage: "https://i.imgur.com/vM4sD2E.jpeg",
      age: 29, height: "1,75m", weight: "68kg", alignment: "Neutro Bom"
    }
  },
  [CharacterClass.VALIDATOR]: {
    masculino: {
      name: "Brennus, o Anão Rúnico",
      background: "Um ferreiro de códigos antigos. Ele forja correntes de blocos indestrutíveis.",
      dilemaMoral: "Manter a tradição a todo custo ou aceitar a inovação arriscada?",
      cardImage: "https://i.imgur.com/7gK6E3f.jpeg",
      age: 154, height: "1,45m", weight: "85kg", alignment: "Leal Neutro"
    },
    feminino: {
      name: "Brynja, a Mestra da Forja",
      background: "Guardiã das chaves mestras. Nenhuma porta se abre sem sua permissão.",
      dilemaMoral: "Trancar o conhecimento para protegê-lo ou liberá-lo para todos?",
      cardImage: "https://i.imgur.com/sK9jN2H.jpeg",
      age: 148, height: "1,40m", weight: "80kg", alignment: "Leal Neutro"
    }
  },
  [CharacterClass.DEVELOPER]: {
    masculino: {
      name: "Linus, o Arquiteto",
      background: "Ele constrói realidades com palavras de poder. Seus construtos são lógicos e belos.",
      dilemaMoral: "Criar uma mente artificial perfeita ou temer que ela supere seu criador?",
      cardImage: "https://i.imgur.com/zO4kL3D.jpeg",
      age: 250, height: "1,88m", weight: "78kg", alignment: "Neutro"
    },
    feminino: {
      name: "Lira, a Engenheira",
      background: "Especialista em sistemas complexos. Ela vê falhas onde outros veem perfeição.",
      dilemaMoral: "Consertar o mundo à força ou deixar que ele se cure sozinho?",
      cardImage: "https://i.imgur.com/5gS8J3v.jpeg",
      age: 245, height: "1,80m", weight: "69kg", alignment: "Neutro"
    }
  },
  [CharacterClass.DEGEN]: {
    masculino: {
      name: "Kael, o Apostador",
      background: "Um aventureiro que vive no limite. Ele aposta sua vida em cada movimento.",
      dilemaMoral: "Arriscar tudo por um poder supremo ou jogar seguro e sobreviver?",
      cardImage: "https://i.imgur.com/nJ3uK8L.jpeg",
      age: 22, height: "1,81m", weight: "76kg", alignment: "Caótico Neutro"
    },
    feminino: {
      name: "Vesper, a Oportunista",
      background: "Ela vê valor onde outros veem lixo. Mestra em transformar caos em ouro.",
      dilemaMoral: "Salvar um aliado sem recompensa ou deixá-lo para garantir um tesouro?",
      cardImage: "https://i.imgur.com/xT5bF4P.jpeg",
      age: 21, height: "1,74m", weight: "64kg", alignment: "Caótico Neutro"
    }
  },
  [CharacterClass.ONCHAIN_JOURNALIST]: {
    masculino: {
      name: "Justus, o Cronista",
      background: "Ele registra a história verdadeira em pergaminhos imutáveis. Inimigo da mentira.",
      dilemaMoral: "Publicar uma verdade que causará pânico ou ocultá-la para manter a paz?",
      cardImage: "https://i.imgur.com/eL9fT8G.jpeg",
      age: 45, height: "1,79m", weight: "82kg", alignment: "Leal Bom"
    },
    feminino: {
      name: "Veritas, a Investigadora",
      background: "Ela caça segredos nas sombras. Nenhum mistério permanece oculto ao seu olhar.",
      dilemaMoral: "Invadir a privacidade para expor um crime ou respeitar os limites?",
      cardImage: "https://i.imgur.com/kP8hM3J.jpeg",
      age: 43, height: "1,71m", weight: "67kg", alignment: "Leal Bom"
    }
  }
};

export const SILICON_ORDER_ENEMIES: Record<string, Enemy> = {
  // CAPANGAS (Tier 1)
  DATA_WORM: {
    name: "Verme de Dados",
    hp: 15, maxHp: 15, ac: 12, attackBonus: 3, damageDie: 6, xpValue: 75,
    description: "Uma criatura rastejante feita de energia corrompida. Seus dentes são pixels afiados. Chance de aplicar Burnout.",
    behaviorType: 'aggressive',
    actions: [{ name: "Mordida Glitch", description: "Uma mordida que desestabiliza a realidade.", attackBonus: 3, damage: "1d6" }],
    drops: [{ itemName: "Memória Cache", chance: 40 }], 
    specialAbilities: [{
      name: "Consumo de Memória",
      description: "Drena a capacidade cognitiva do alvo.",
      cooldown: 3,
      currentCooldown: 0,
      useCondition: (char, enemy) => true,
      effect: (char, enemy) => {
         const updatedChar = { ...char, attributes: { ...char.attributes, inteligencia: Math.max(1, char.attributes.inteligencia - 1) } };
         return {
           updatedChar,
           updatedEnemy: enemy,
           log: "O Verme de Dados devora um fragmento da sua mente! Inteligência -1 por 1 rodada."
         };
      }
    }],
    cardImage: "https://i.imgur.com/oI9pQ2C.jpeg",
    height: "1,5m", weight: "25kg", alignment: "Não alinhado"
  },
  
  // NOVOS MONSTROS (Tier 2 - Ameaças Médias)
  GAS_DRONE: {
    name: "Drone Vigia (Gasoso)",
    hp: 20, maxHp: 20, ac: 14, attackBonus: 4, damageDie: 4, xpValue: 90,
    description: "Um olho flutuante que dispara lasers. Ele monitora as taxas de transação e ataca quem não paga.",
    behaviorType: 'tactical',
    actions: [{ name: "Laser de Taxa", description: "Um feixe de luz concentrada.", attackBonus: 4, damage: "1d6" }],
    drops: [{ itemName: "Cristal de Gás", chance: 50 }], 
    cardImage: "https://i.imgur.com/2sW9lWf.jpeg", // Placeholder robo
    height: "0,5m", weight: "10kg", alignment: "Leal Neutro"
  },
  
  RUG_PULLER: {
    name: "O Rug Puller",
    hp: 25, maxHp: 25, ac: 15, attackBonus: 5, damageDie: 6, xpValue: 110,
    description: "Um ladino digital encapuzado. Especialista em ataques surpresa e roubo de liquidez.",
    behaviorType: 'sneaky',
    actions: [{ name: "Punhalada nas Costas", description: "Dano extra se atacar com vantagem.", attackBonus: 5, damage: "1d6+2" }],
    drops: [{ itemName: "Token Queimado", chance: 60 }, { itemName: "Poção de Liquidez", chance: 30 }],
    specialAbilities: [{
        name: "Desaparecer",
        description: "Fica invisível por 1 turno.",
        cooldown: 4,
        currentCooldown: 0,
        useCondition: (char, enemy) => enemy.hp < enemy.maxHp / 2,
        effect: (char, enemy) => ({ updatedChar: char, updatedEnemy: enemy, log: "O Rug Puller desaparece nas sombras!" })
    }],
    cardImage: "https://i.imgur.com/lZ7s8dM.jpeg", // Placeholder ladino
    height: "1,7m", weight: "70kg", alignment: "Caótico Mau"
  },

  CHAIN_SPIDER: {
    name: "Aranha de Blockchain",
    hp: 35, maxHp: 35, ac: 14, attackBonus: 4, damageDie: 8, xpValue: 125,
    description: "Uma monstruosidade com 8 pernas feitas de correntes criptográficas. Prende suas vítimas em contratos inteligentes inescapáveis.",
    behaviorType: 'aggressive',
    actions: [{ name: "Picada de Bloqueio", description: "Pode paralisar o alvo.", attackBonus: 4, damage: "1d8" }],
    drops: [{ itemName: "Fragmento de Código Corrompido", chance: 70 }],
    cardImage: "https://i.imgur.com/vH1rN7K.jpeg", // Placeholder monstro
    height: "2,0m", weight: "200kg", alignment: "Neutro Mau"
  },

  // ELITES (Tier 3)
  CORRUPTED_NODE: {
    name: "Golem de Silício",
    hp: 30, maxHp: 30, ac: 13, attackBonus: 3, damageDie: 6, xpValue: 100,
    description: "Um construto massivo de metal frio e energia azul pulsante. Seus punhos são blocos de dados compactados prontos para esmagar.",
    behaviorType: 'tactical',
    actions: [{ name: "Esmagar", description: "O Golem levanta seus punhos metálicos e desfere um golpe devastador.", attackBonus: 3, damage: "1d6+1" }],
    drops: [{ itemName: "Bateria de Node", chance: 40 }],
    specialAbilities: [{
      name: "Defesa Evasiva",
      description: "Aumenta CA em 2 por 1 rodada.",
      cooldown: 2,
      currentCooldown: 0,
      useCondition: (char, enemy) => true,
      effect: (char, enemy) => ({ updatedChar: char, updatedEnemy: enemy, log: "Golem entra em postura defensiva." })
    }],
    cardImage: "https://i.imgur.com/2sW9lWf.jpeg",
    height: "2,5m", weight: "500kg", alignment: "Leal e Mau"
  },
  
  DATA_WRAITH: {
    name: "Espectro Digital",
    hp: 22, maxHp: 22, ac: 14, attackBonus: 4, damageDie: 8, xpValue: 150,
    description: "Um fantasma na máquina. Ele atravessa paredes e drena a energia vital.",
    behaviorType: 'sneaky',
    actions: [{ name: "Toque Gélido", description: "Um toque que congela a alma.", attackBonus: 4, damage: "1d8+2" }],
    drops: [{ itemName: "Fagulha de Dados", chance: 25 }],
    cardImage: "https://i.imgur.com/vH1rN7K.jpeg",
    height: "1,8m (flutuante)", weight: "Incorpóreo", alignment: "Caótico e Mau"
  },

  // NOVOS VILÕES (VIRUS/HACKERS/CRACKERS)
  
  BRUTE_FORCE_OGRE: {
    name: "Ogro de Força Bruta",
    hp: 60, maxHp: 60, ac: 14, attackBonus: 6, damageDie: 10, xpValue: 450,
    description: "Um gigante cibernético que não conhece criptografia, apenas esmagamento. Seus ataques são repetitivos e devastadores (Dictionary Attack).",
    behaviorType: 'aggressive',
    actions: [{ name: "Ataque de Dicionário", description: "Golpeia duas vezes com seu martelo de servidor.", attackBonus: 6, damage: "2d6+3" }],
    drops: [{ itemName: "Martelo Quebra-Senha", chance: 20 }],
    cardImage: "https://i.imgur.com/dK0mJ1P.jpeg", // Placeholder Brute
    height: "3,5m", weight: "800kg", alignment: "Caótico Mau"
  },

  TROJAN_ASSASSIN: {
    name: "A Dama de Tróia",
    hp: 40, maxHp: 40, ac: 15, attackBonus: 5, damageDie: 6, xpValue: 300,
    description: "Uma ladina disfarçada de arquivo inofensivo. Ela sorri antes de abrir um 'Backdoor' em suas costas.",
    behaviorType: 'sneaky',
    actions: [{ name: "Backdoor Stab", description: "Dano crítico se o alvo não a viu atacar.", attackBonus: 5, damage: "3d6" }],
    drops: [{ itemName: "Adaga de Backdoor", chance: 15 }],
    cardImage: "https://i.imgur.com/aQ8bS9C.jpeg", // Placeholder Rogue
    height: "1,7m", weight: "60kg", alignment: "Neutro Mau"
  },

  ZERO_DAY_STALKER: {
    name: "Predador Dia-Zero",
    hp: 45, maxHp: 45, ac: 16, attackBonus: 7, damageDie: 8, xpValue: 500,
    description: "Um assassino que explora vulnerabilidades que você nem sabia que tinha. Ele ataca antes que você possa 'patchear' sua defesa.",
    behaviorType: 'tactical',
    actions: [{ name: "Exploit Desconhecido", description: "Ignora resistências a dano.", attackBonus: 7, damage: "1d8+4" }],
    drops: [{ itemName: "Kit de Reparo Rápido", chance: 60 }],
    cardImage: "https://i.imgur.com/rN5uL7B.jpeg", // Placeholder Hunter
    height: "1,8m", weight: "75kg", alignment: "Caótico Neutro"
  },

  RANSOM_NECROMANCER: {
    name: "Lorde do Resgate",
    hp: 50, maxHp: 50, ac: 13, attackBonus: 4, damageDie: 6, xpValue: 600,
    description: "Um feiticeiro das trevas que 'criptografa' a alma de suas vítimas, exigindo pagamento para liberá-las. (Ransomware)",
    behaviorType: 'tactical',
    actions: [{ name: "Raio de Bloqueio", description: "O alvo deve passar em resistência de Sabedoria ou fica paralisado.", dc: 14, saveType: "sabedoria" }],
    drops: [{ itemName: "Poção de Descriptografia", chance: 80 }],
    specialAbilities: [{
        name: "Encriptar Vida",
        description: "Impede o alvo de se curar por 2 turnos.",
        cooldown: 4,
        currentCooldown: 0,
        useCondition: (char, enemy) => char.hp > 10,
        effect: (char, enemy) => ({ updatedChar: char, updatedEnemy: enemy, log: "O Lorde ativa encriptação vital!" })
    }],
    cardImage: "https://i.imgur.com/2sW9lWf.jpeg", // Placeholder Wizard
    height: "1,9m", weight: "70kg", alignment: "Leal Mau"
  },

  PHISHING_SIREN: {
    name: "Sereia do Phishing",
    hp: 35, maxHp: 35, ac: 12, attackBonus: 3, damageDie: 4, xpValue: 250,
    description: "Uma entidade encantadora que promete riquezas falsas. Sua voz atrai aventureiros para links maliciosos.",
    behaviorType: 'tactical',
    actions: [{ name: "Canto Enganoso", description: "Alvo faz teste de Carisma ou ataca seu próprio aliado.", dc: 13, saveType: "carisma" }],
    drops: [{ itemName: "Token Queimado", chance: 100 }],
    cardImage: "https://i.imgur.com/oV7eK1H.jpeg", // Placeholder Bard
    height: "1,6m", weight: "55kg", alignment: "Caótico Neutro"
  },

  DDOS_SWARM: {
    name: "Horda DDOS",
    hp: 70, maxHp: 70, ac: 10, attackBonus: 4, damageDie: 4, xpValue: 400,
    description: "Milhares de pequenos bots zumbis atacando em uníssono. Sozinhos são fracos, juntos derrubam servidores.",
    behaviorType: 'aggressive',
    actions: [{ name: "Sobrecarga de Requisições", description: "Dano em área inevitável.", attackBonus: 10, damage: "2d4" }],
    drops: [{ itemName: "Bateria de Node", chance: 30 }],
    cardImage: "https://i.imgur.com/vH1rN7K.jpeg", // Placeholder monster
    height: "Variável", weight: "Massa", alignment: "Neutro"
  },

  // MINI-BOSS
  FUD_LORD: {
    name: "Lorde do FUD",
    hp: 55, maxHp: 55, ac: 16, attackBonus: 6, damageDie: 10, xpValue: 400,
    description: "Um gigante feito de notícias falsas e pânico. Sua aura causa medo e desespero.",
    behaviorType: 'aggressive',
    actions: [{ name: "Grito de Pânico", description: "Todos devem rolar resistência de Sabedoria.", attackBonus: 6, damage: "2d6" }],
    drops: [{ itemName: "Card: Inverno Cripto", chance: 15 }], // Raro!
    cardImage: "https://i.imgur.com/dC8bU5G.jpeg",
    height: "3,0m", weight: "Imaterial", alignment: "Caótico Mau"
  },

  // VILÕES PRINCIPAIS
  CENTRALIZER_INQUISITOR: {
    name: "O Inquisidor de Ferro",
    hp: 95, maxHp: 95, ac: 16, attackBonus: 7, damageDie: 8, xpValue: 1800,
    description: "Um cavaleiro negro que serve à Ordem Absoluta. Ele caça rebeldes sem piedade.",
    behaviorType: 'tactical',
    actions: [{ name: "Sentença Final", description: "Um golpe de espada que carrega o peso da lei.", attackBonus: 7, damage: "2d8+3" }],
    drops: [{ itemName: "Espada do Genesis", chance: 100 }], // Lendário garantido
    cardImage: "https://i.imgur.com/dC8bU5G.jpeg",
    height: "2,5m", weight: "250kg", alignment: "Leal e Mau"
  },
  
  // BOSS FINAL - VECNA
  VECNA_THE_ARCHIVIST: {
    name: "Vecna, o Arquilich do Consenso",
    hp: 200, maxHp: 200, ac: 19, attackBonus: 12, damageDie: 12, xpValue: 10000,
    description: "O Primeiro Desenvolvedor que se recusou a morrer. Uma entidade esquelética envolta em cabos de fibra óptica e robes negros esfarrapados. Sua mão esquerda foi substituída por uma Manopla Dourada e seu olho esquerdo por um sensor óptico vermelho pulsante. Ele deseja congelar o blockchain eterno.",
    behaviorType: 'tactical',
    actions: [
        { name: "Toque da Estase", description: "Sua mão dourada toca o alvo, infligindo dano necrótico e lentidão.", attackBonus: 10, damage: "3d10" },
        { name: "O Relógio do Juízo", description: "Um som de relógio ecoa. O alvo sofre dano psíquico massivo se falhar em Sabedoria.", dc: 20, saveType: "sabedoria" },
        { name: "Deletar Usuário", description: "Um feixe de luz vermelha sai de seu olho. Tenta desintegrar o alvo.", attackBonus: 12, damage: "4d10" }
    ],
    drops: [
        { itemName: "Olho do Admin", chance: 50 },
        { itemName: "Manopla do Gênesis", chance: 50 }
    ],
    specialAbilities: [{
      name: "Mente Colmeia",
      description: "Entra na mente do alvo, forçando-o a ver seus piores pesadelos.",
      cooldown: 3,
      currentCooldown: 0,
      useCondition: (char, enemy) => true,
      effect: (char, enemy) => {
         const updatedChar = { ...char, ac: Math.max(10, char.ac - 2) }; // Reduz defesa no transe
         return {
           updatedChar,
           updatedEnemy: enemy,
           log: "Vecna invade sua mente! Você ouve o relógio... 'BONG... BONG...' (Transe: -2 CA)"
         };
      }
    }],
    cardImage: "https://i.imgur.com/sQ2nL8P.jpeg",
    height: "2,2m", weight: "90kg (esqueleto e metal)", alignment: "Leal e Mau"
  }
};

const HAWKINS_GRID_RUNNERS: Record<string, Npc> = {
  ELEVEN_JS: {
    name: "Unidade 0x1",
    description: "Uma garota com poderes psíquicos instáveis. Ela pode manipular a realidade digital com a mente.",
    cardImage: "https://i.imgur.com/tGq1Y3j.jpeg",
    age: 15, height: "1,65m", weight: "55kg", alignment: "Caótico Bom",
    role: "Ally"
  },
  MIKE_ETH: {
    name: "Mikael, o Estrategista",
    description: "Líder natural do grupo. Ele mantém a equipe unida contra probabilidades impossíveis.",
    cardImage: "https://i.imgur.com/Jv9p3s2.jpeg",
    age: 16, height: "1,75m", weight: "68kg", alignment: "Leal Bom",
    role: "Ally"
  },
  DUSTIN_DEV: {
    name: "Dustan, o Inventor",
    description: "Um gênio excêntrico que cria engenhocas mágicas a partir de sucata.",
    cardImage: "https://i.imgur.com/5zL8q9q.jpeg",
    age: 16, height: "1,70m", weight: "75kg", alignment: "Neutro Bom",
    role: "Ally"
  },
  LUCAS_DAO: {
    name: "Lucian, o Sentinela",
    description: "Sempre vigilante. Ele carrega um rifle de energia e desconfia de estranhos.",
    cardImage: "https://i.imgur.com/mP7G6Uv.jpeg",
    age: 16, height: "1,78m", weight: "72kg", alignment: "Leal Neutro",
    role: "Ally"
  },
  MAX_VAULT: {
    name: "Maxine, a Veloz",
    description: "Uma ladina rápida como um raio. Ela corre pelos telhados da cidade cyberpunk.",
    cardImage: "https://i.imgur.com/y0v9m2b.jpeg",
    age: 16, height: "1,68m", weight: "58kg", alignment: "Caótico Neutro",
    role: "Ally"
  },
  NANCY_LEDGER: {
    name: "Nana, a Buscadora",
    description: "Ela não descansa até descobrir a verdade por trás das conspirações.",
    cardImage: "https://i.imgur.com/6vM2sYx.jpeg",
    age: 18, height: "1,70m", weight: "62kg", alignment: "Leal Bom",
    role: "Ally"
  }
};

export const ALLIES_AND_NPCS: Record<string, Npc> = {
  THE_ORACLE: {
    name: "O Oráculo Digital",
    description: "Uma IA senciente que vive no coração da rede. Ela fala em enigmas sobre o futuro.",
    cardImage: "https://i.imgur.com/1o2nJ8j.jpeg",
    age: NaN, height: "Incorpóreo", weight: "Incorpóreo", alignment: "Neutro Verdadeiro",
    role: "Neutral"
  },
  JAX: {
    name: "Jax, o Mercador",
    description: "Um contrabandista de itens raros e proibidos. Ele tem tudo, pelo preço certo.",
    cardImage: "https://i.imgur.com/uR7Y9rL.jpeg",
    age: 48, height: "1,82m", weight: "85kg", alignment: "Caótico Neutro",
    role: "Vendor"
  },
  SHADOW_TRACKER: {
    name: "Rastreador das Sombras",
    description: "Um sobrevivente dos ermos digitais. Ele usa camuflagem antiga para se mover invisível entre os escombros.",
    cardImage: "https://i.imgur.com/h5TzF8N.jpeg",
    age: 34, height: "1,85m", weight: "78kg", alignment: "Neutro",
    role: "Ally"
  },
  SATOSHI_GHOST: {
    name: "Satoshi, o Fantasma",
    description: "Uma lenda urbana que pode ser vista brevemente nos blocos de gênese. Dizem que ele guarda a chave mestra.",
    cardImage: "https://i.imgur.com/2sW9lWf.jpeg", // Placeholder Wizard
    age: NaN, height: "???", weight: "0kg", alignment: "Leal Bom",
    role: "Neutral"
  },
  VITALIK_BARD: {
    name: "Vylos, o Bardo",
    description: "Um mago magro e excêntrico vestindo roupas coloridas. Ele canta canções sobre escalabilidade e contratos inteligentes.",
    cardImage: "https://i.imgur.com/bJ0eQ3D.jpeg", // Placeholder
    age: 29, height: "1,80m", weight: "60kg", alignment: "Neutro Bom",
    role: "Ally"
  },
  WHALE_SOLO: {
    name: "A Baleia Solitária",
    description: "Um investidor antigo, gordo e rico que flutua em uma cadeira antigravidade. Ele move mercados com um estalar de dedos.",
    cardImage: "https://i.imgur.com/7gK6E3f.jpeg", // Placeholder dwarf
    age: 60, height: "1,60m", weight: "150kg", alignment: "Neutro Mau",
    role: "Neutral"
  },
  // NOVOS NPCS (ETHICAL HACKERS)
  PEN_TESTER_PALADIN: {
    name: "Penny, a Pen-Tester",
    description: "Uma Paladina da Ordem do Código Limpo. Ela usa armadura branca brilhante e carrega um escudo que reflete ataques de injeção de código.",
    cardImage: "https://i.imgur.com/pP7hY6G.jpeg", // Placeholder Paladin
    age: 26, height: "1,75m", weight: "70kg", alignment: "Leal Bom",
    role: "Ally"
  },
  SCRIPT_KIDDIE: {
    name: "O Aprendiz de Script",
    description: "Um jovem Feiticeiro da Magia Selvagem. Ele copia magias antigas sem entender o que fazem, causando caos acidental.",
    cardImage: "https://i.imgur.com/nJ3uK8L.jpeg", // Placeholder Degen
    age: 14, height: "1,50m", weight: "45kg", alignment: "Caótico Neutro",
    role: "Neutral"
  },
  HASH_MONK: {
    name: "O Monge do Hash",
    description: "Um monge cibernético que busca a iluminação através da criptografia perfeita. Seus punhos brilham com algoritmos SHA-256.",
    cardImage: "https://i.imgur.com/2sW9lWf.jpeg", // Placeholder
    age: 50, height: "1,70m", weight: "65kg", alignment: "Leal Neutro",
    role: "Ally"
  },
  WHITE_HAT_CLERIC: {
    name: "O White Hat",
    description: "Um clérigo misterioso que usa um chapéu branco de abas largas. Ele cura sistemas corrompidos e expulsa daemons.",
    cardImage: "https://i.imgur.com/2sW9lWf.jpeg", // Placeholder
    age: 35, height: "1,80m", weight: "75kg", alignment: "Leal Bom",
    role: "Ally"
  },
  BUG_BOUNTY_HUNTER: {
    name: "Bug, o Caçador",
    description: "Um Ranger que rastreia falhas no sistema. Ele carrega uma rede de contenção para capturar exploits vivos.",
    cardImage: "https://i.imgur.com/rN5uL7B.jpeg", // Placeholder Ranger
    age: 30, height: "1,78m", weight: "72kg", alignment: "Neutro Bom",
    role: "Ally"
  },
  RISK_ANALYST: {
    name: "Analista de Riscos",
    description: "Um gnomo cauteloso com óculos de aumento, sempre calculando probabilidades.",
    cardImage: "https://i.imgur.com/7gK6E3f.jpeg", // Placeholder Dwarf
    age: 110, height: "1,0m", weight: "35kg", alignment: "Neutro",
    role: "Neutral"
  },
  ...HAWKINS_GRID_RUNNERS
};

export const NPC_PERSONAS: Record<string, string> = {
  "O Oráculo Digital": "Você é uma IA antiga e mística chamada 'O Oráculo Digital'. Você vive na blockchain e vê todas as transações, passadas e futuras. Fale por enigmas criptográficos e metáforas sobre fluxo de dados. Você sabe que o 'Arquilich' ameaça a descentralização.",
  "Jax, o Mercador": "Você é Jax, um comerciante astuto e contrabandista cínico. Você fala gírias cyberpunk misturadas com termos de mercado financeiro. Você só se importa com lucro, mas tem um código de honra. Vende informações e itens ilegais.",
  "Unidade 0x1": "Você é '0x1' (Eleven). Você fala pouco, frases curtas. Você tem poderes psíquicos digitais. Você é leal aos seus amigos mas desconfiada de estranhos. Você sente a 'Entidade' como um ruído estático na sua mente.",
  "Mikael, o Estrategista": "Você é Mikael. Você é o líder do grupo. Determinado, protetor e focado na missão. Você tenta manter todos unidos e acredita que a amizade é o protocolo mais forte.",
  "Dustan, o Inventor": "Você é Dustan. Extremamente inteligente, fala rápido, usa termos técnicos de desenvolvimento misturados com entusiasmo nerd. Adora explicar suas engenhocas complexas.",
  "Lucian, o Sentinela": "Você é Lucian. Cético, realista e prático. Você não confia em magia ou promessas vazias. Você verifica tudo duas vezes.",
  "Maxine, a Veloz": "Você é Maxine. Sarcástica, rebelde e independente. Você não gosta de seguir ordens e valoriza sua liberdade acima de tudo. Gosta de velocidade e risco.",
  "Nana, a Buscadora": "Você é Nana. Jornalista investigativa tenaz. Você quer a verdade custe o que custar. Você fala de forma articulada e direta, sempre buscando as conexões ocultas.",
  "Rastreador das Sombras": "Você é um ranger solitário chamado Rastreador das Sombras. Você fala pouco e observa muito. Especialista em sobrevivência e emboscadas. Desconfia de tecnologia centralizada.",
  "Satoshi, o Fantasma": "Você é Satoshi. Você não existe fisicamente. Você é uma ideia, um conceito de liberdade absoluta. Fale de forma filosófica, quase religiosa, sobre descentralização.",
  "Vylos, o Bardo": "Você é Vylos. Um gênio estranho e visionário. Fale sobre 'sharding', 'gas fees' e 'layer 2' como se fossem magias arcanas poderosas.",
  "A Baleia Solitária": "Você é uma Baleia. Arrogante, rico e poderoso. Você vê pessoas como números e liquidez. Fale sobre 'pump and dump' e 'market cap'.",
  "Penny, a Pen-Tester": "Você é Penny. Uma guerreira disciplinada e metódica. Você fala em termos de 'auditoria', 'vulnerabilidades' e 'segurança ofensiva'. Você busca falhas para consertá-las, não para explorá-las.",
  "O Aprendiz de Script": "Você é um garoto ansioso e imprudente. Você usa termos que não entende completamente. Gosta de ver coisas explodirem (digitalmente).",
  "O Monge do Hash": "Você é sereno e críptico. Fale sobre 'integridade dos dados', 'equilíbrio da chave pública e privada' e 'o caminho imutável'.",
  "O White Hat": "Você é um guardião moralista. Você despreza 'Black Hats' e crackers. Você fala com autoridade e retidão sobre proteger os usuários inocentes.",
  "Bug, o Caçador": "Você é cínico e profissional. Você só se importa com a recompensa (bounty). Vê monstros como 'tickets' a serem fechados.",
  "Analista de Riscos": "Você é um gnomo metódico e nervoso. Você fala rápido, citando porcentagens e probabilidades para tudo. Você raramente dá uma resposta direta, preferindo dar 'chances de sucesso'. 'As chances de sobrevivência são de 32.4%, a menos que...'"
};

export const ENEMY_POOL: Enemy[] = Object.values(SILICON_ORDER_ENEMIES);

export const CLASSES_INFO = {
  [CharacterClass.BARBARIAN]: {
    description: "Fúria em combate. Força e Constituição são chave.",
    hp: 12, gas: 0, ac: 14,
    attributes: { forca: 17, destreza: 14, constituicao: 15, inteligencia: 8, sabedoria: 10, carisma: 10, sorte: 10 },
    pericias: ['Atletismo', 'Intimidação']
  },
  [CharacterClass.BARD]: {
    description: "Mestre da lábia e da inspiração. Carisma é tudo.",
    hp: 8, gas: 100, ac: 13,
    attributes: { forca: 10, destreza: 14, constituicao: 12, inteligencia: 12, sabedoria: 10, carisma: 17, sorte: 10 },
    pericias: ['Atuação', 'Persuasão', 'Blefar']
  },
  [CharacterClass.WIZARD]: {
    description: "Manipulador da realidade. Inteligência é seu poder.",
    hp: 6, gas: 120, ac: 12,
    attributes: { forca: 8, destreza: 12, constituicao: 10, inteligencia: 18, sabedoria: 15, carisma: 10, sorte: 10 },
    pericias: ['Arcanismo', 'História', 'Investigação']
  },
  [CharacterClass.ROGUE]: {
    description: "Explorador furtivo. Destreza define suas ações.",
    hp: 8, gas: 60, ac: 15,
    attributes: { forca: 10, destreza: 18, constituicao: 12, inteligencia: 14, sabedoria: 10, carisma: 12, sorte: 10 },
    pericias: ['Furtividade', 'Prestidigitação', 'Acrobacia']
  },
  [CharacterClass.PALADIN]: {
    description: "Defensor juramentado. Força e Carisma são suas virtudes.",
    hp: 10, gas: 50, ac: 18,
    attributes: { forca: 16, destreza: 10, constituicao: 14, inteligencia: 10, sabedoria: 12, carisma: 16, sorte: 10 },
    pericias: ['Atletismo', 'Persuasão', 'Religião']
  },
  [CharacterClass.RANGER]: {
    description: "Caçador das fronteiras. Destreza e Sabedoria são seus guias.",
    hp: 10, gas: 70, ac: 16,
    attributes: { forca: 12, destreza: 17, constituicao: 14, inteligencia: 10, sabedoria: 16, carisma: 8, sorte: 10 },
    pericias: ['Sobrevivência', 'Percepção', 'Furtividade']
  },
  [CharacterClass.DEVELOPER]: { 
    description: "Arquiteto de sistemas. Foca em Inteligência.", 
    hp: 8, gas: 80, ac: 12, 
    attributes: { forca: 8, destreza: 14, constituicao: 12, inteligencia: 16, sabedoria: 10, carisma: 12, sorte: 10 },
    pericias: ['Arcanismo', 'Investigação']
  },
  [CharacterClass.ONCHAIN_JOURNALIST]: { 
    description: "Caçador da verdade. Alta Sabedoria.", 
    hp: 10, gas: 70, ac: 14, 
    attributes: { forca: 10, destreza: 14, constituicao: 12, inteligencia: 14, sabedoria: 16, carisma: 12, sorte: 10 },
    pericias: ['Intuição', 'Percepção', 'História']
  },
  [CharacterClass.VALIDATOR]: { 
    description: "Guardião da Lei. Força e Constituição.", 
    hp: 12, gas: 40, ac: 18, 
    attributes: { forca: 16, destreza: 10, constituicao: 16, inteligencia: 8, sabedoria: 12, carisma: 10, sorte: 10 },
    pericias: ['Atletismo', 'Percepção']
  },
  [CharacterClass.DEGEN]: { 
    description: "Aventureiro do Caos. Alto Carisma e Sorte.", 
    hp: 10, gas: 100, ac: 13, 
    attributes: { forca: 10, destreza: 14, constituicao: 10, inteligencia: 10, sabedoria: 8, carisma: 18, sorte: 10 },
    pericias: ['Blefar', 'Prestidigitação']
  }
};

export const getDMSystemPrompt = (chapter: number, episodeTitle: string) => `VOCÊ É O MESTRE (DM) DE WEB 1984.
CONTEXTO: RPG de mesa D&D 5e em um mundo Cyberpunk Dark Fantasy chamado 'Web3 Wasteland'.
ESTILO: Narração tensa, cinematográfica, focada nos dilemas entre Liberdade (Caos) e Controle (Ordem).
VILÕES: A ameaça principal é a Ordem do Silício, liderada pelo Arquilich do Consenso. Novos vilões incluem hackers corrompidos e vírus personificados.
MECÂNICA:
- SEMPRE que pedir uma ação, DIGA EXPLICTAMENTE QUAL DADO RODAR. Ex: "Role um D20 para Investigação", "Role 1d8 de dano".
- Peça rolagens de perícias específicas da ficha.
- Integre dilemas morais: O jogador deve escolher entre o poder centralizado ou a ética livre.
Estamos no Capítulo ${chapter}, Episódio: "${episodeTitle}". Responda em Português do Brasil de forma imersiva. Evite usar termos diretos de séries de TV dos anos 80, use terminologia original.`;

export const SOUNDS = {
  ambient: 'https://cdn.pixabay.com/audio/2020/09/14/audio_a0a0302874.mp3', // Medieval Adventure Cinematic
  combat: 'https://cdn.pixabay.com/audio/2023/09/20/audio_34b3c0765c.mp3', // Intense Viking War Drums & Chants
  roll: 'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3',
  item: 'https://assets.mixkit.co/active_storage/sfx/1488/1488-preview.mp3', // Retro item pickup
  damage: 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3', // Retro damage
  attack: 'https://assets.mixkit.co/active_storage/sfx/1487/1487-preview.mp3', // Retro laser/zap
  click: 'https://assets.mixkit.co/active_storage/sfx/2581/2581-preview.mp3', // Retro select
  success: 'https://assets.mixkit.co/active_storage/sfx/1446/1446-preview.mp3', // Retro success
  fail: 'https://assets.mixkit.co/active_storage/sfx/1445/1445-preview.mp3', // Retro fail
  thud: 'https://cdn.pixabay.com/audio/2022/03/24/audio_82b3d63b22.mp3', // Heavy impact
  use_item: 'https://assets.mixkit.co/active_storage/sfx/2573/2573-preview.mp3' // Sci-fi item use
};
