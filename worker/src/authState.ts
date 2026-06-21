import {
  BufferJSON,
  initAuthCreds,
  proto,
  type AuthenticationCreds,
  type SignalKeyStore,
} from "@whiskeysockets/baileys";
import type { SupabaseClient } from "@supabase/supabase-js";
import { decryptJson, encryptJson, parseEncryptionKey } from "./crypto.js";
import type { WorkerDatabase } from "./supabase.js";

/** Serialized signal key store (category → id → value) */
type KeysBlob = Record<string, Record<string, unknown>>;

const baileysStringify = (data: unknown) => JSON.stringify(data, BufferJSON.replacer);
const baileysParse = <T>(text: string): T => JSON.parse(text, BufferJSON.reviver) as T;

export type SupabaseAuthState = {
  state: { creds: AuthenticationCreds; keys: SignalKeyStore };
  saveCreds: () => Promise<void>;
};

export async function useSupabaseAuthState(
  accountId: string,
  supabase: SupabaseClient<WorkerDatabase>,
  encryptionKeyHex: string,
): Promise<SupabaseAuthState> {
  const key = parseEncryptionKey(encryptionKeyHex);

  const { data: row } = await supabase
    .from("wa_sessions")
    .select("creds_encrypted, keys_encrypted")
    .eq("wa_account_id", accountId)
    .maybeSingle();

  let creds: AuthenticationCreds = initAuthCreds();
  let keysData: KeysBlob = {};
  let cachedKeysEncrypted: string | null = row?.keys_encrypted ?? null;

  if (row?.creds_encrypted) {
    creds = decryptJson<AuthenticationCreds>(key, row.creds_encrypted, baileysParse);
  }
  if (row?.keys_encrypted) {
    keysData = decryptJson<KeysBlob>(key, row.keys_encrypted, baileysParse);
  }

  const upsertSession = async (creds_encrypted: string, keys_encrypted: string | null) => {
    const { error } = await supabase.from("wa_sessions").upsert(
      { wa_account_id: accountId, creds_encrypted, keys_encrypted },
      { onConflict: "wa_account_id" },
    );
    if (error) throw new Error(error.message);
    cachedKeysEncrypted = keys_encrypted;
  };

  const keys: SignalKeyStore = {
    get: async (type, ids) => {
      const bucket = keysData[type] ?? {};
      const result: Record<string, unknown> = {};
      for (const id of ids) {
        let value: unknown = bucket[id];
        if (type === "app-state-sync-key" && value) {
          value = proto.Message.AppStateSyncKeyData.fromObject(
            value as proto.Message.IAppStateSyncKeyData,
          );
        }
        result[id] = value;
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return result as any;
    },
    set: async (data) => {
      for (const category of Object.keys(data)) {
        const store = keysData[category] ?? {};
        const entries = data[category as keyof typeof data];
        if (!entries) continue;
        for (const id of Object.keys(entries)) {
          const value = entries[id as keyof typeof entries];
          if (value) store[id] = value as unknown;
          else delete store[id];
        }
        keysData[category] = store;
      }
      const keys_encrypted = encryptJson(key, keysData, baileysStringify);
      const creds_encrypted = encryptJson(key, creds, baileysStringify);
      await upsertSession(creds_encrypted, keys_encrypted);
    },
  };

  const saveCreds = async () => {
    const creds_encrypted = encryptJson(key, creds, baileysStringify);
    await upsertSession(creds_encrypted, cachedKeysEncrypted ?? encryptJson(key, keysData, baileysStringify));
  };

  return { state: { creds, keys }, saveCreds };
}
