
// Serviço de Banco de Dados Local usando IndexedDB
// Isso permite salvar imagens (base64) e dados de personagens persistentemente no navegador
// Funciona como um "banco de dados SQL" local para o cliente.

const DB_NAME = 'Web1984_Assets_DB';
const DB_VERSION = 1;
const STORE_IMAGES = 'images'; // Armazena as imagens em base64
const STORE_CHARACTERS = 'characters'; // Armazena fichas completas

interface ImageRecord {
  id: string; // Nome do personagem ou ID único
  data: string; // Base64 da imagem
  timestamp: number;
}

export const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => {
      console.error("Erro ao abrir banco de dados:", event);
      reject("Erro ao abrir DB");
    };

    request.onsuccess = (event) => {
      resolve((event.target as IDBOpenDBRequest).result);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      
      // Store para Imagens (Chave: Nome do Personagem)
      if (!db.objectStoreNames.contains(STORE_IMAGES)) {
        db.createObjectStore(STORE_IMAGES, { keyPath: 'id' });
      }

      // Store para Personagens (Chave: Nome do Personagem)
      if (!db.objectStoreNames.contains(STORE_CHARACTERS)) {
        db.createObjectStore(STORE_CHARACTERS, { keyPath: 'name' });
      }
    };
  });
};

export const saveImageToDB = async (id: string, base64Data: string): Promise<void> => {
  try {
    const db = await initDB();
    const tx = db.transaction(STORE_IMAGES, 'readwrite');
    const store = tx.objectStore(STORE_IMAGES);
    
    const record: ImageRecord = {
      id: id,
      data: base64Data,
      timestamp: Date.now()
    };

    store.put(record);
    return new Promise((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
  } catch (error) {
    console.error("Falha ao salvar imagem no DB:", error);
  }
};

export const getImageFromDB = async (id: string): Promise<string | null> => {
  try {
    const db = await initDB();
    const tx = db.transaction(STORE_IMAGES, 'readonly');
    const store = tx.objectStore(STORE_IMAGES);
    const request = store.get(id);

    return new Promise((resolve) => {
      request.onsuccess = () => {
        const result = request.result as ImageRecord;
        resolve(result ? result.data : null);
      };
      request.onerror = () => resolve(null);
    });
  } catch (error) {
    console.error("Falha ao ler imagem do DB:", error);
    return null;
  }
};

export const clearDB = async () => {
    const db = await initDB();
    const tx = db.transaction([STORE_IMAGES, STORE_CHARACTERS], 'readwrite');
    tx.objectStore(STORE_IMAGES).clear();
    tx.objectStore(STORE_CHARACTERS).clear();
};
