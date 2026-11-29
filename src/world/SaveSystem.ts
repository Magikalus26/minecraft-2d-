// ============================================================================
// SaveSystem.ts — IndexedDB Primary Persistence + localStorage Fallback
// ============================================================================

import { SerializedMekanismState } from '../mods/mekanism';
import { SerializedStorageState } from '../mods/storage';
import { SerializedContraption } from '../physics/ContraptionEntity';
import { SerializedChunk } from './WorldGenerator';

export interface InventorySlotData {
  blockId: number;
  count: number;
}

export interface SavePayload {
  version: number;
  savedAt: number;
  seedStr: string;
  dayTime: number;
  player: {
    x: number;
    y: number;
    facing: 1 | -1;
    pilotingId: number | null;
  };
  selectedSlot: number;
  inventory: InventorySlotData[];
  chunks: SerializedChunk[];
  contraptions: SerializedContraption[];
  mods?: {
    mekanism?: SerializedMekanismState;
    storage?: SerializedStorageState;
  };
}

const DB_NAME = 'minecraft2d_create_db';
const STORE_NAME = 'saves';
const SAVE_KEY = 'primary_world_v1';
const LS_FALLBACK_KEY = 'minecraft2d_create_save_v1';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveWorldState(payload: SavePayload): Promise<'indexeddb' | 'localstorage'> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(payload, SAVE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return 'indexeddb';
  } catch {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(payload));
    return 'localstorage';
  }
}

export async function loadWorldState(): Promise<SavePayload | null> {
  try {
    const db = await openDb();
    const res = await new Promise<SavePayload | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(SAVE_KEY);
      req.onsuccess = () => resolve(req.result as SavePayload | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (res && res.version === 1) return res;
  } catch {
    // Fallback below
  }

  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavePayload;
    return parsed.version === 1 ? parsed : null;
  } catch {
    return null;
  }
}

export async function clearWorldState(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(SAVE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(LS_FALLBACK_KEY);
  } catch {
    // ignore
  }
}
