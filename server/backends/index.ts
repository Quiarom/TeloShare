import { SupabaseDropStore, SupabaseObjectStore } from './supabase';
import type { DropStore, ObjectStore } from './types';

let dropStore: DropStore | undefined;
let objectStore: ObjectStore | undefined;

export function getDropStore(): DropStore {
  if (!dropStore) {
    const backend = process.env.DROP_STORE_BACKEND ?? 'supabase';
    if (backend !== 'supabase') throw new Error(`Unsupported DROP_STORE_BACKEND: ${backend}`);
    dropStore = new SupabaseDropStore();
  }
  return dropStore;
}

export function getObjectStore(): ObjectStore {
  if (!objectStore) {
    const backend = process.env.OBJECT_STORE_BACKEND ?? 'supabase';
    if (backend !== 'supabase') throw new Error(`Unsupported OBJECT_STORE_BACKEND: ${backend}`);
    objectStore = new SupabaseObjectStore();
  }
  return objectStore;
}
