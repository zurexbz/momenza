import type { MemoryProject } from "../types";
import { normalizeSettings } from "./settings";

const DATABASE_NAME = "memory-mosaic";
const DATABASE_VERSION = 1;
const PROJECT_STORE = "projects";
const SETTINGS_STORE = "settings";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(PROJECT_STORE)) {
        database.createObjectStore(PROJECT_STORE, { keyPath: "id" });
      }
      if (!database.objectStoreNames.contains(SETTINGS_STORE)) {
        database.createObjectStore(SETTINGS_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Moment Vault could not be opened."));
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Moment Vault request failed."));
  });
}

export function serializeProject(project: MemoryProject): string {
  return JSON.stringify({ ...project, settings: normalizeSettings(project.settings) });
}

export function deserializeProject(value: string): MemoryProject {
  const parsed = JSON.parse(value) as MemoryProject;
  if (!parsed.id || !parsed.createdAt || !Array.isArray(parsed.photos)) {
    throw new Error("This Momenza project is incomplete or damaged.");
  }
  return { ...parsed, settings: normalizeSettings(parsed.settings) };
}

export async function saveProject(project: MemoryProject): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(PROJECT_STORE, "readwrite");
  transaction.objectStore(PROJECT_STORE).put({ ...project, settings: normalizeSettings(project.settings) });
  await new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Project could not be saved."));
    transaction.onabort = () => reject(transaction.error ?? new Error("Saving was interrupted."));
  });
  database.close();
}

export async function listProjects(): Promise<MemoryProject[]> {
  const database = await openDatabase();
  const projects = await requestResult(database.transaction(PROJECT_STORE).objectStore(PROJECT_STORE).getAll());
  database.close();
  return projects
    .map((project) => ({ ...project, settings: normalizeSettings(project.settings) }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function deleteProject(id: string): Promise<void> {
  const database = await openDatabase();
  await requestResult(database.transaction(PROJECT_STORE, "readwrite").objectStore(PROJECT_STORE).delete(id));
  database.close();
}

export async function eraseAllLocalData(): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction([PROJECT_STORE, SETTINGS_STORE], "readwrite");
  transaction.objectStore(PROJECT_STORE).clear();
  transaction.objectStore(SETTINGS_STORE).clear();
  await new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Local data could not be erased."));
  });
  database.close();
}
