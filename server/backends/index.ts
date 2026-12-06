import { FilesystemObjectStore } from './filesystem';
import { SqliteDropStore } from './sqlite';
import { SupabaseDropStore, SupabaseObjectStore } from './supabase';
import type { DropStore, ObjectStore } from './types';

let dropStore: DropStore | undefined;
let objectStore: ObjectStore | undefined;

export function getDropStore(): DropStore {
  if (!dropStore) {
    const backend = process.env.DROP_STORE_BACKEND ?? 'supabase';
    if (backend === 'sqlite') dropStore = new SqliteDropStore();
    else if (backend === 'supabase') dropStore = new SupabaseDropStore();
    else throw new Error(`Unsupported DROP_STORE_BACKEND: ${backend}`);
  }
  return dropStore;
}

export function getObjectStore(): ObjectStore {
  if (!objectStore) {
    const backend = process.env.OBJECT_STORE_BACKEND ?? 'supabase';
    if (backend === 'filesystem') objectStore = new FilesystemObjectStore();
    else if (backend === 'supabase') objectStore = new SupabaseObjectStore();
    else throw new Error(`Unsupported OBJECT_STORE_BACKEND: ${backend}`);
  }
  return objectStore;
}
