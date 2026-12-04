import { parseJourney, type Journey } from "./journey";

const DB_NAME = "flipbook";
const STORE_NAME = "workspace";
const CURRENT_KEY = "current-journey";
const CLEARED_KEY = "flipbook:cleared";
let memoryFallback: Journey | null = null;

function markCleared() {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(CLEARED_KEY, "1");
  } catch {
    // IndexedDB remains the primary store when localStorage is unavailable.
  }
}

function wasCleared() {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(CLEARED_KEY) === "1";
  } catch {
    return false;
  }
}

function removeClearedMarker() {
  try {
    if (typeof localStorage !== "undefined") localStorage.removeItem(CLEARED_KEY);
  } catch {
    // The marker is only a fallback guard against stale records.
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is unavailable"));
      return;
    }

    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open storage"));
  });
}

export async function loadJourney(): Promise<Journey | null> {
  if (wasCleared()) return null;
  try {
    const db = await openDatabase();
    const result = await new Promise<unknown>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(CURRENT_KEY);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return parseJourney(result);
  } catch {
    return memoryFallback;
  }
}

export async function saveJourney(journey: Journey): Promise<boolean> {
  memoryFallback = journey;
  markCleared();
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put(journey, CURRENT_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    db.close();
    removeClearedMarker();
    return true;
  } catch {
    return false;
  }
}

export async function clearJourney(): Promise<boolean> {
  memoryFallback = null;
  markCleared();
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).delete(CURRENT_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}
