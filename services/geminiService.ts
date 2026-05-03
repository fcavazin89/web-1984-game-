
import { GoogleGenAI, Modality } from "@google/genai";
import { getDMSystemPrompt, NPC_PERSONAS } from "../constants";
import { GameLog, Character, Npc } from "../types";

const getAi = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

const isQuotaError = (error: any) => {
  return (
    error?.status === 'RESOURCE_EXHAUSTED' || 
    error?.code === 429 ||
    error?.error?.code === 429 || 
    error?.error?.status === 'RESOURCE_EXHAUSTED' ||
    (typeof error?.message === 'string' && (error.message.includes('429') || error.message.includes('RESOURCE_EXHAUSTED')))
  );
};

// Helper for retrying functions on 500 errors
async function generateWithRetry<T>(fn: () => Promise<T>, retries = 3): Promise<T | null> {
    for (let i = 0; i < retries; i++) {
        try {
            return await fn();
        } catch (error: any) {
            const isInternal = error.status === 500 || error.code === 500 || (error.message && error.message.includes('Internal error'));
            if (isInternal && i < retries - 1) {
                console.warn(`Attempt ${i + 1} failed with 500, retrying in 1.5s...`);
                await new Promise(r => setTimeout(r, 1500));
                continue;
            }
            if (isQuotaError(error)) {
                console.warn("Quota Exceeded in Gemini Service.");
                return null;
            }
            console.error("Gemini API Error after retries:", error);
            return null;
        }
    }
    return null;
}

export async function getNextStoryNode(
  history: GameLog[],
  character: Character,
  playerAction: string,
  chapter: number,
  episodeTitle: string,
  rollResult?: number
) {
  const ai = getAi();
  const model = "gemini-3-pro-preview";
  
  const conversationHistory = history.map(h => 
    `${h.role === 'dm' ? 'Mestre' : 'Jogador'}: ${h.text}`
  ).join('\n');

  const prompt = `
[D&D 5E RULES - MANUAL DO JOGADOR]
Histórico da Sessão:
${conversationHistory}

Ação do Jogador: "${playerAction}"
${rollResult ? `Resultado do Dado D20: ${rollResult}` : 'O mestre deve interpretar a intenção.'}

Personagem: ${character.name} (${character.class})
Gênero: ${character.gender}
Atributos: FOR:${character.attributes.forca}, DES:${character.attributes.destreza}, CON:${character.attributes.constituicao}, INT:${character.attributes.inteligencia}, SAB:${character.attributes.sabedoria}, CAR:${character.attributes.carisma}
HP: ${character.hp}/${character.maxHp}

INSTRUÇÃO: 
Narre a reação do mundo. 
IMPORTANTE: Se uma ação for necessária, DIGA EXPLICITAMENTE PARA O JOGADOR QUAL DADO ROLAR (Ex: "Role um D20 para Investigação", "Role um D8 de dano").
Se houver combate, anuncie a iniciativa. Seja visceral.
`;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        systemInstruction: getDMSystemPrompt(chapter, episodeTitle),
        temperature: 0.9,
      }
    });

    return response.text || "O sistema falhou... role novamente.";
  } catch (error: any) {
    if (isQuotaError(error)) {
        console.warn("Gemini API Quota Exceeded (Story).");
        return "⚠️ A conexão com o Oráculo foi interrompida temporariamente. O Mestre continuará em breve.";
    }
    console.error("Gemini API Error:", error);
    return "Erro na Matrix. O Mestre está offline.";
  }
}

export async function interactWithNpc(
    npc: Npc, 
    playerInput: string, 
    history: GameLog[], 
    chapter: number
): Promise<string> {
    const ai = getAi();
    const persona = NPC_PERSONAS[npc.name] || `Você é ${npc.name}, um ${npc.role} no mundo de Web3 Wasteland.`;

    const recentHistory = history.slice(-5).map(h => `${h.role}: ${h.text}`).join('\n');

    const prompt = `
    Contexto do Jogo (Últimos Eventos):
    ${recentHistory}

    Jogador diz: "${playerInput}"

    Responda como ${npc.name}. Mantenha a personalidade descrita. Seja conciso.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: prompt,
            config: {
                systemInstruction: `INTERPRETE ESTE PERSONAGEM:\n${persona}\n\nMundo: Web3 Wasteland, Dark Cyberpunk Fantasy. Capítulo ${chapter}.`,
                temperature: 0.8
            }
        });
        return response.text || "...";
    } catch (error) {
        console.error("NPC Interaction Error:", error);
        return "O canal de comunicação com este NPC está instável.";
    }
}

export async function generateSpeech(text: string): Promise<string | null> {
  if (!text || text.trim() === "") {
    console.warn("generateSpeech called with empty text.");
    return null;
  }

  const ai = getAi();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: ['AUDIO'], // Use string 'AUDIO' to avoid Enum issues
        speechConfig: {
          voiceConfig: {
            // 'Charon' é a voz mais grave/profunda, ideal para narrador de rádio/noir
            prebuiltVoiceConfig: { voiceName: 'Charon' }, 
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio || null;
  } catch (error: any) {
    if (isQuotaError(error)) {
        console.warn("TTS Quota Exceeded.");
        return null;
    }
    console.error("TTS Error:", error);
    return null;
  }
}

export async function generateSceneImage(description: string, chapterTitle: string): Promise<string | null> {
  const ai = getAi();
  const prompt = `Fantasy RPG Illustration: Dark 1980s retro-futuristic atmosphere, cyber-dungeon or digital void. Scene: ${description}. Dark amber and teal cinematic lighting, neon runes. High quality digital painting, Dungeons and Dragons style art.`;

  return generateWithRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ text: prompt }] },
      config: { imageConfig: { aspectRatio: "1:1" } }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  });
}

// Nova função para gerar imagens de ação de combate
export async function generateCombatActionImage(attackerName: string, defenderName: string, actionDescription: string): Promise<string | null> {
  const ai = getAi();
  const prompt = `Dynamic RPG combat scene illustration.
  Attacker: ${attackerName}.
  Defender: ${defenderName}.
  Action: ${actionDescription}.
  Style: Dark retro-futuristic fantasy, 80s Stranger Things vibe, neon lights, glitch effects, intense action freeze-frame, digital art masterpiece. High contrast.`;

  return generateWithRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ text: prompt }] },
      config: { imageConfig: { aspectRatio: "16:9" } }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  });
}

export async function generateHoloCardImage(name: string, description: string, referenceImageBase64?: string): Promise<string | null> {
    const ai = getAi();
    let promptText = `Holographic trading card illustration, epic dark fantasy character portrait of "${name}". 
    The character is a ${description}. 
    Style: Iridescent, shimmering, glowing neon edges, dark background, detailed digital art, centered bust shot, RPG TCG style.`;

    const parts: any[] = [];
    if (referenceImageBase64) {
        const cleanBase64 = referenceImageBase64.split(',')[1] || referenceImageBase64;
        parts.push({
            inlineData: {
                data: cleanBase64,
                mimeType: 'image/png' 
            }
        });
        promptText += ` IMPORTANT: Transform the person in the provided image into this character class/style, keeping facial features recognizable but stylized as a cyberpunk fantasy hero.`;
    }
    parts.push({ text: promptText });

    return generateWithRetry(async () => {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: parts },
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
        return null;
    });
}

export async function generateChapterMapImage(chapterNumber: number, chapterTitle: string): Promise<string | null> {
    const ai = getAi();
    
    const getChapterMapPrompt = (num: number, title: string): string => {
      const baseStyle = "Epic fantasy world map, Dark Fantasy art style, dark and mysterious, volumetric lighting, red lightning, digital painting, high detail.";
      switch (num) {
        case 1:
          return `${baseStyle} A map of a desolate valley with a glowing cyber-garage in the center. Key locations: 'The Glitch Mountains', 'Data Volcano', and 'The Lab'. A shadowy dragon lurks in the sky. Title: '${title}'.`;
        case 2:
          return `${baseStyle} A map of a sprawling digital kingdom with neon pathways. A giant skeletal figure looms over the mountains. Key locations: 'The Chat Citadel' and 'Gateway'. Title: '${title}'.`;
        case 3:
          return `${baseStyle} A vertical map of a floating citadel. At the center is a glowing 'Core'. Surrounded by protective rings. A cosmic horror monster attacks from above. Title: '${title}'.`;
        case 4:
          return `${baseStyle} A vertical split-world map. The top half is a majestic kingdom. The bottom is a dark, corrupted mirror version infested with spiders. Title: '${title}'.`;
        case 5:
          return `${baseStyle} A map of a massive steel city at night. Glowing ominous text floats in the air. Title: '${title}'.`;
        case 6:
          return `${baseStyle} A map of a cosmic abyss. A central, glowing crystal is fractured. A colossal skeletal entity with tentacles made of code is attacking it. Floating islands. Title: '${title}'.`;
        default:
          return `${baseStyle} A mysterious and uncharted territory on a fantasy map. Title: '${title}'.`;
      }
    };

    const prompt = getChapterMapPrompt(chapterNumber, chapterTitle);

    return generateWithRetry(async () => {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [{ text: prompt }] },
            config: { imageConfig: { aspectRatio: "1:1" } }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
        return null;
    });
}

export async function generateWorldMapImage(): Promise<string | null> {
    const ai = getAi();
    const prompt = `Epic fantasy world map for 'Web3 Wasteland'. A continent shaped like a digital circuit board. Include key locations: 'The Glitch Valley', 'Neon Citadel', 'Floating Isles', a glowing red chasm called the 'Abyss', a futuristic steel city, and a shattered cosmic void. Dark Fantasy art style, dark and mysterious, volumetric lighting, red lightning, digital painting, high detail, retrofuturistic, 80s aesthetic. Use a 16:9 aspect ratio.`;

    return generateWithRetry(async () => {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [{ text: prompt }] },
            config: { imageConfig: { aspectRatio: "16:9" } }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
        return null;
    });
}

export async function generateCombatVideo(characterName: string, characterDesc: string, enemyName: string, enemyDesc: string, action: string): Promise<string | null> {
    const win = window as any;
    if (win.aistudio) {
        const hasKey = await win.aistudio.hasSelectedApiKey();
        if (!hasKey) {
            await win.aistudio.openSelectKey();
        }
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY }); // Create fresh instance
    const prompt = `Epic cinematic fantasy battle scene. 
    Character: ${characterName}, appearance: ${characterDesc}.
    Enemy: ${enemyName}, appearance: ${enemyDesc}.
    Action: ${action}.
    Style: Dark retro-futuristic fantasy, 80s Stranger Things vibe mixed with D&D, dramatic lighting, intense action, high quality CGI, 4k resolution.`;

    try {
        let operation = await ai.models.generateVideos({
            model: 'veo-3.1-fast-generate-preview',
            prompt: prompt,
            config: {
                numberOfVideos: 1,
                resolution: '720p',
                aspectRatio: '16:9'
            }
        });

        while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 5000));
            operation = await ai.operations.getVideosOperation({ operation: operation });
        }

        const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (downloadLink) {
             return `${downloadLink}&key=${process.env.API_KEY}`;
        }
        return null;
    } catch (error: any) {
        console.error("Veo Video Generation Error:", error);
        if (error.status === 403 || error.code === 403 || (error.message && error.message.includes('403'))) {
             alert("Erro de Permissão (403): Sua chave API não tem acesso ao modelo Veo (Vídeo) ou o faturamento não está ativado. Tente selecionar uma chave paga.");
        }
        return null;
    }
}

export async function generateMiniatureVideo(name: string, description: string): Promise<string | null> {
    const win = window as any;
    if (win.aistudio) {
        const hasKey = await win.aistudio.hasSelectedApiKey();
        if (!hasKey) {
            await win.aistudio.openSelectKey();
        }
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = `A 360-degree rotating turntable shot of a highly detailed hand-painted tabletop RPG miniature of ${name}. 
    Description: ${description}. 
    The miniature is placed on a simple black base, isolated on a dark, moody smoky background. 
    Style: Macro photography, shallow depth of field, 80s dark fantasy aesthetic, professional product video, 3d render style. Loopable motion.`;

    try {
        let operation = await ai.models.generateVideos({
            model: 'veo-3.1-fast-generate-preview',
            prompt: prompt,
            config: {
                numberOfVideos: 1,
                resolution: '720p',
                aspectRatio: '9:16' // Portrait for card style
            }
        });

        while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 5000));
            operation = await ai.operations.getVideosOperation({ operation: operation });
        }

        const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (downloadLink) {
             return `${downloadLink}&key=${process.env.API_KEY}`;
        }
        return null;
    } catch (error: any) {
        console.error("Miniature Video Error:", error);
        if (error.status === 403 || error.code === 403 || (error.message && error.message.includes('403'))) {
             alert("Erro de Permissão (403): Sua chave API não tem acesso ao modelo Veo (Vídeo) ou o faturamento não está ativado.");
        }
        return null;
    }
}
