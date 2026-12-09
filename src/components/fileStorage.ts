/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */

type DataFileHandle = {
  name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<{
    write(data: string): Promise<void>;
    close(): Promise<void>;
    abort?(): Promise<void>;
  }>;
  queryPermission(options: { mode: "readwrite" }): Promise<PermissionState>;
  requestPermission(options: { mode: "readwrite" }): Promise<PermissionState>;
};

type FilePickerWindow = Window & {
  showOpenFilePicker?: (options: {
    multiple: boolean;
    types: Array<{
      description: string;
      accept: Record<string, string[]>;
    }>;
  }) => Promise<DataFileHandle[]>;
  showSaveFilePicker?: (options: {
    suggestedName: string;
    types: Array<{
      description: string;
      accept: Record<string, string[]>;
    }>;
  }) => Promise<DataFileHandle>;
};

type StorageDocument = {
  formatVersion: 1;
  updatedAt: string;
  data: Record<string, unknown>;
};

export type FileStorageStatus = {
  phase:
    | "checking"
    | "unsupported"
    | "needs-file"
    | "permission-needed"
    | "ready"
    | "saving"
    | "error";
  fileName?: string;
  error?: string;
};

const STORAGE_KEYS = [
  "taskflow.todos.v1",
  "expense-tracker.expenses.v1",
  "creatorflow.ideas.v1",
  "creatorflow.scripts.v1",
  "creatorflow.schedule.v1",
  "creatorflow.projects.v1",
  "creatorflow.notes.v1",
  "creatorflow.references.v1",
  "creatorflow.publications.v1",
  "devflow.bookmarks.v1",
  "devflow.learnings.v1",
  "devflow.annual-goals.v1"
];
const DATABASE_NAME = "devflow-file-storage";
const HANDLE_STORE = "files";
const HANDLE_ID = "active-data-file";
const FILE_VERSION = 1;

const listeners = new Set<(status: FileStorageStatus) => void>();
const fileData = new Map<string, string>();
let status: FileStorageStatus = { phase: "checking" };
let activeHandle: DataFileHandle | null = null;
let writes = Promise.resolve();
let writeRevision = 0;

function publish(nextStatus: FileStorageStatus): void {
  status = nextStatus;
  listeners.forEach((listener) => listener(status));
}

export function getFileStorageStatus(): FileStorageStatus {
  return status;
}

export function subscribeToFileStorage(
  listener: (status: FileStorageStatus) => void
): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getStoredItem(key: string): string | null {
  if (activeHandle) return fileData.get(key) ?? null;
  return localStorage.getItem(key);
}

export function setStoredItem(key: string, value: string): void {
  if (!activeHandle) {
    localStorage.setItem(key, value);
    return;
  }
  JSON.parse(value);
  fileData.set(key, value);
  queueFileWrite();
}

function getPickerWindow(): FilePickerWindow {
  return window as FilePickerWindow;
}

function hasFilePicker(): boolean {
  const picker = getPickerWindow();
  return (
    typeof picker.showOpenFilePicker === "function" ||
    typeof picker.showSaveFilePicker === "function"
  );
}

export function getFilePickerCapabilities(): {
  open: boolean;
  save: boolean;
} {
  const picker = getPickerWindow();
  return {
    open: typeof picker.showOpenFilePicker === "function",
    save: typeof picker.showSaveFilePicker === "function"
  };
}

function openHandleDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(HANDLE_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getSavedHandle(): Promise<DataFileHandle | undefined> {
  const database = await openHandleDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(HANDLE_STORE, "readonly");
    const request = transaction.objectStore(HANDLE_STORE).get(HANDLE_ID);
    request.onsuccess = () =>
      resolve(request.result as DataFileHandle | undefined);
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => database.close();
    transaction.onerror = () => reject(transaction.error);
  });
}

async function saveHandle(handle: DataFileHandle): Promise<void> {
  const database = await openHandleDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(HANDLE_STORE, "readwrite");
    transaction.objectStore(HANDLE_STORE).put(handle, HANDLE_ID);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
  database.close();
}

function parseStorageDocument(text: string): StorageDocument | null {
  if (!text.trim()) return null;
  const parsed: unknown = JSON.parse(text);
  if (!parsed || typeof parsed !== "object") {
    throw new Error("The selected file is not a DevFlow data file.");
  }
  const candidate = parsed as Record<string, unknown>;
  if (
    candidate.formatVersion !== FILE_VERSION ||
    !candidate.data ||
    typeof candidate.data !== "object" ||
    Array.isArray(candidate.data)
  ) {
    throw new Error(
      "The selected file has an unsupported or invalid DevFlow data format."
    );
  }
  return candidate as StorageDocument;
}

function readLegacyData(): Map<string, string> {
  const legacyData = new Map<string, string>();
  for (const key of STORAGE_KEYS) {
    const value = localStorage.getItem(key);
    if (value !== null) {
      JSON.parse(value);
      legacyData.set(key, value);
    }
  }
  return legacyData;
}

function encodeData(data: Map<string, string>): Record<string, unknown> {
  const encoded: Record<string, unknown> = {};
  data.forEach((value, key) => {
    encoded[key] = JSON.parse(value);
  });
  return encoded;
}

function decodeData(data: Record<string, unknown>): Map<string, string> {
  const decoded = new Map<string, string>();
  for (const key of Object.keys(data)) {
    const value = JSON.stringify(data[key]);
    if (value !== undefined) decoded.set(key, value);
  }
  return decoded;
}

function createStorageDocument(): string {
  const data = encodeData(fileData);
  const document: StorageDocument = {
    formatVersion: FILE_VERSION,
    updatedAt: new Date().toISOString(),
    data
  };
  return JSON.stringify(document, null, 2);
}

async function writeFileSnapshot(
  handle: DataFileHandle,
  content: string
): Promise<void> {
  const writable = await handle.createWritable();
  try {
    await writable.write(content);
    await writable.close();
  } catch (error) {
    if (writable.abort) await writable.abort();
    throw error;
  }
}

function queueFileWrite(): void {
  if (!activeHandle) return;
  const handle = activeHandle;
  const snapshot = createStorageDocument();
  const revision = ++writeRevision;
  publish({ phase: "saving", fileName: handle.name });
  writes = writes
    .catch(() => undefined)
    .then(() => writeFileSnapshot(handle, snapshot))
    .then(
      () => {
        if (activeHandle === handle && revision === writeRevision) {
          publish({ phase: "ready", fileName: handle.name });
        }
      },
      (error: unknown) => {
        if (activeHandle === handle && revision === writeRevision) {
          publish({
            phase: "error",
            fileName: handle.name,
            error: `Could not save the data file: ${errorMessage(error)}`
          });
        }
      }
    );
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function activateHandle(handle: DataFileHandle): Promise<void> {
  let permission = await handle.queryPermission({ mode: "readwrite" });
  if (permission !== "granted") {
    permission = await handle.requestPermission({ mode: "readwrite" });
  }
  if (permission !== "granted") {
    await saveHandle(handle);
    publish({ phase: "permission-needed", fileName: handle.name });
    return;
  }

  await writes.catch(() => undefined);
  const previousData = activeHandle ? new Map(fileData) : null;
  const file = await handle.getFile();
  const parsedDocument = parseStorageDocument(await file.text());
  if (parsedDocument) {
    fileData.clear();
    decodeData(parsedDocument.data).forEach((value, key) =>
      fileData.set(key, value)
    );
  } else {
    const legacyData = previousData ?? readLegacyData();
    fileData.clear();
    legacyData.forEach((value, key) => fileData.set(key, value));
  }

  activeHandle = handle;
  await saveHandle(handle);
  publish({ phase: "ready", fileName: handle.name });
  queueFileWrite();
}

export async function initializeFileStorage(): Promise<void> {
  if (!hasFilePicker() || !("indexedDB" in window)) {
    publish({ phase: "unsupported" });
    return;
  }
  try {
    const handle = await getSavedHandle();
    if (!handle) {
      publish({ phase: "needs-file" });
      return;
    }
    const permission = await handle.queryPermission({ mode: "readwrite" });
    if (permission !== "granted") {
      publish({ phase: "permission-needed", fileName: handle.name });
      return;
    }
    await activateHandle(handle);
  } catch (error) {
    publish({
      phase: "error",
      fileName: activeHandle?.name,
      error: errorMessage(error)
    });
  }
}

export async function reconnectSavedDataFile(): Promise<void> {
  try {
    const handle = await getSavedHandle();
    if (!handle) {
      publish({ phase: "needs-file" });
      return;
    }
    await activateHandle(handle);
  } catch (error) {
    publish({
      phase: "error",
      fileName: activeHandle?.name,
      error: errorMessage(error)
    });
  }
}

export async function chooseExistingDataFile(): Promise<void> {
  const picker = getPickerWindow().showOpenFilePicker;
  if (!picker) {
    publish({
      phase: "error",
      fileName: activeHandle?.name,
      error: "Opening an existing JSON file is unavailable in this browser."
    });
    return;
  }
  const previousHandle = activeHandle;
  writeRevision += 1;
  publish({ phase: "checking", fileName: previousHandle?.name });
  try {
    const [handle] = await picker({
      multiple: false,
      types: [
        {
          description: "DevFlow JSON data",
          accept: { "application/json": [".json"] }
        }
      ]
    });
    if (!handle) {
      publish(
        previousHandle
          ? { phase: "ready", fileName: previousHandle.name }
          : { phase: "needs-file" }
      );
      return;
    }
    await activateHandle(handle);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      await writes.catch(() => undefined);
      publish(
        previousHandle
          ? { phase: "ready", fileName: previousHandle.name }
          : { phase: "needs-file" }
      );
      return;
    }
    publish({
      phase: "error",
      fileName: previousHandle?.name,
      error: errorMessage(error)
    });
  }
}

export async function createDataFile(): Promise<void> {
  const picker = getPickerWindow().showSaveFilePicker;
  if (!picker) {
    publish({
      phase: "error",
      fileName: activeHandle?.name,
      error: "Creating a JSON file is unavailable in this browser."
    });
    return;
  }
  const previousHandle = activeHandle;
  writeRevision += 1;
  publish({ phase: "checking", fileName: previousHandle?.name });
  try {
    const handle = await picker({
      suggestedName: "devflow-data.json",
      types: [
        {
          description: "DevFlow JSON data",
          accept: { "application/json": [".json"] }
        }
      ]
    });
    await activateHandle(handle);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      await writes.catch(() => undefined);
      publish(
        previousHandle
          ? { phase: "ready", fileName: previousHandle.name }
          : { phase: "needs-file" }
      );
      return;
    }
    publish({
      phase: "error",
      fileName: previousHandle?.name,
      error: errorMessage(error)
    });
  }
}
