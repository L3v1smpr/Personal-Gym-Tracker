"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { ActiveSessionDraft, SyncMutation } from "@/types/workout";
import { isSupabaseSchemaMissingError } from "@/lib/supabase/auth-errors";

const DB_NAME = "fuerzalog-offline";
const DB_VERSION = 1;
const STORE_DRAFTS = "drafts";
const STORE_MUTATIONS = "mutations";
const LS_DRAFT_PREFIX = "fuerzalog:draft:";
const LS_QUEUE_KEY = "fuerzalog:sync-queue";

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_DRAFTS)) {
          db.createObjectStore(STORE_DRAFTS, { keyPath: "sessionId" });
        }
        if (!db.objectStoreNames.contains(STORE_MUTATIONS)) {
          db.createObjectStore(STORE_MUTATIONS, { keyPath: "id" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveActiveDraft(draft: ActiveSessionDraft): Promise<void> {
  const sessionId = draft.session.id;
  try {
    window.localStorage.setItem(`${LS_DRAFT_PREFIX}${sessionId}`, JSON.stringify(draft));
  } catch {
    // Fallback a IndexedDB si localStorage está lleno
  }
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_DRAFTS, "readwrite");
      tx.objectStore(STORE_DRAFTS).put({ sessionId, ...draft });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadActiveDraft(
  sessionId: string
): Promise<ActiveSessionDraft | null> {
  const db = await openDb();
  if (db) {
    const idbResult = await new Promise<ActiveSessionDraft | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_DRAFTS, "readonly");
        const req = tx.objectStore(STORE_DRAFTS).get(sessionId);
        req.onsuccess = () => {
          const val = req.result as (ActiveSessionDraft & { sessionId: string }) | undefined;
          resolve(
            val
              ? {
                  session: val.session,
                  updatedAt: val.updatedAt,
                  dirty: val.dirty,
                }
              : null
          );
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (idbResult) return idbResult;
  }

  try {
    const raw = window.localStorage.getItem(`${LS_DRAFT_PREFIX}${sessionId}`);
    if (!raw) return null;
    return JSON.parse(raw) as ActiveSessionDraft;
  } catch {
    return null;
  }
}

export async function clearActiveDraft(sessionId: string): Promise<void> {
  try {
    window.localStorage.removeItem(`${LS_DRAFT_PREFIX}${sessionId}`);
  } catch {
    // Ignorado
  }
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_DRAFTS, "readwrite");
      tx.objectStore(STORE_DRAFTS).delete(sessionId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function readLsQueue(): SyncMutation[] {
  try {
    const raw = window.localStorage.getItem(LS_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SyncMutation[]) : [];
  } catch {
    return [];
  }
}

function writeLsQueue(queue: SyncMutation[]) {
  try {
    window.localStorage.setItem(LS_QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Ignorado
  }
}

export async function enqueueMutation(mutation: SyncMutation): Promise<void> {
  const queue = readLsQueue();
  queue.push(mutation);
  writeLsQueue(queue);

  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_MUTATIONS, "readwrite");
      tx.objectStore(STORE_MUTATIONS).put(mutation);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function listPendingMutations(sessionId?: string): Promise<SyncMutation[]> {
  let mutations: SyncMutation[] = [];
  const db = await openDb();
  if (db) {
    mutations = await new Promise<SyncMutation[]>((resolve) => {
      try {
        const tx = db.transaction(STORE_MUTATIONS, "readonly");
        const req = tx.objectStore(STORE_MUTATIONS).getAll();
        req.onsuccess = () => resolve((req.result as SyncMutation[]) ?? []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }
  if (mutations.length === 0) {
    mutations = readLsQueue();
  }
  mutations.sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
  return sessionId ? mutations.filter((m) => m.sessionId === sessionId) : mutations;
}

async function removeMutation(id: string): Promise<void> {
  writeLsQueue(readLsQueue().filter((m) => m.id !== id));
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_MUTATIONS, "readwrite");
      tx.objectStore(STORE_MUTATIONS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function applyMutation(
  supabase: SupabaseClient<Database>,
  mutation: SyncMutation
): Promise<void> {
  const p = mutation.payload;

  switch (mutation.type) {
    case "update_session": {
      const patch = p.patch as Database["public"]["Tables"]["workout_sessions"]["Update"];
      let { error } = await supabase
        .from("workout_sessions")
        .update(patch)
        .eq("id", mutation.sessionId);
      if (error && isSupabaseSchemaMissingError(error)) {
        const legacyPatch = { ...patch };
        delete legacyPatch.warmup_notes;
        delete legacyPatch.safety_notes;
        const retry = await supabase
          .from("workout_sessions")
          .update(legacyPatch)
          .eq("id", mutation.sessionId);
        error = retry.error;
      }
      if (error) throw error;
      return;
    }
    case "add_session_exercise": {
      const row = p.row as Database["public"]["Tables"]["session_exercises"]["Insert"];
      let { error } = await supabase.from("session_exercises").upsert(row);
      if (error && isSupabaseSchemaMissingError(error)) {
        const legacyRow = { ...row };
        delete legacyRow.target_weight_kg;
        delete legacyRow.tempo;
        delete legacyRow.set_protocol;
        const retry = await supabase.from("session_exercises").upsert(legacyRow);
        error = retry.error;
      }
      if (error) throw error;
      return;
    }
    case "replace_session_exercise": {
      const seId = p.sessionExerciseId as string;
      const exerciseId = p.exerciseId as string;
      const { error } = await supabase
        .from("session_exercises")
        .update({ exercise_id: exerciseId })
        .eq("id", seId);
      if (error) throw error;
      return;
    }
    case "delete_session_exercise": {
      const seId = p.sessionExerciseId as string;
      const { error } = await supabase.from("session_exercises").delete().eq("id", seId);
      if (error) throw error;
      return;
    }
    case "update_session_exercise": {
      const seId = p.sessionExerciseId as string;
      const patch = p.patch as Database["public"]["Tables"]["session_exercises"]["Update"];
      let { error } = await supabase
        .from("session_exercises")
        .update(patch)
        .eq("id", seId);
      if (error && isSupabaseSchemaMissingError(error)) {
        const legacyPatch = { ...patch };
        delete legacyPatch.target_weight_kg;
        delete legacyPatch.tempo;
        delete legacyPatch.set_protocol;
        const retry = await supabase
          .from("session_exercises")
          .update(legacyPatch)
          .eq("id", seId);
        error = retry.error;
      }
      if (error) throw error;
      return;
    }
    case "reorder_session_exercises": {
      const items = p.items as { id: string; order_index: number }[];
      for (const item of items) {
        const { error } = await supabase
          .from("session_exercises")
          .update({ order_index: item.order_index })
          .eq("id", item.id);
        if (error) throw error;
      }
      return;
    }
    case "upsert_set": {
      const row = p.row as Database["public"]["Tables"]["workout_sets"]["Insert"];
      const { error } = await supabase.from("workout_sets").upsert(row);
      if (error) throw error;
      return;
    }
    case "delete_set": {
      const setId = p.setId as string;
      const { error } = await supabase.from("workout_sets").delete().eq("id", setId);
      if (error) throw error;
      return;
    }
  }
}

export async function flushSyncQueue(
  supabase: SupabaseClient<Database>,
  sessionId?: string
): Promise<{ flushed: number; remaining: number }> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    const pending = await listPendingMutations(sessionId);
    return { flushed: 0, remaining: pending.length };
  }

  const queue = await listPendingMutations(sessionId);
  let flushed = 0;

  for (const mutation of queue) {
    try {
      await applyMutation(supabase, mutation);
      await removeMutation(mutation.id);
      flushed += 1;
    } catch {
      // Si falla por red o error transitorio, conservamos la cola en orden
      break;
    }
  }

  const remainingList = await listPendingMutations(sessionId);
  return { flushed, remaining: remainingList.length };
}
