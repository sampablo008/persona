import { Boom } from "@hapi/boom";
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  type WASocket,
} from "@whiskeysockets/baileys";
import type { SupabaseClient } from "@supabase/supabase-js";
import pino from "pino";
import QRCode from "qrcode";
import { useSupabaseAuthState, type SupabaseAuthState } from "./authState.js";
import {
  updateAccountStatus,
  type WaSessionStatus,
  type WorkerDatabase,
} from "./supabase.js";
import { processMessageMedia } from "./mediaProcessor.js";
import { syncContactProfile } from "./contactProfile.js";
import {
  applyHistorySync,
  upsertChatFromMessage,
  upsertContact,
  upsertMessage,
  updateMessageStatus,
} from "./sync.js";
import type { WorkerEnv } from "./env.js";

const logger = pino({ level: process.env.LOG_LEVEL ?? "info" });

type SessionEntry = {
  accountId: string;
  socket: WASocket | null;
  status: WaSessionStatus;
  qrDataUrl: string | null;
  connecting: boolean;
  reconnectTimer?: ReturnType<typeof setTimeout>;
  auth?: SupabaseAuthState;
  credsSaveChain: Promise<void>;
  profileSyncInFlight: Set<string>;
};

export class SessionManager {
  private sessions = new Map<string, SessionEntry>();
  private connectLocks = new Map<string, Promise<{ status: WaSessionStatus; qr?: string | null }>>();
  private supabase: SupabaseClient<WorkerDatabase>;
  private env: WorkerEnv;

  constructor(supabase: SupabaseClient<WorkerDatabase>, env: WorkerEnv) {
    this.supabase = supabase;
    this.env = env;
  }

  getStatus(accountId: string): WaSessionStatus {
    return this.sessions.get(accountId)?.status ?? "disconnected";
  }

  getQrDataUrl(accountId: string): string | null {
    return this.sessions.get(accountId)?.qrDataUrl ?? null;
  }

  getSocket(accountId: string): WASocket | null {
    return this.sessions.get(accountId)?.socket ?? null;
  }

  private isCorruptSessionError(err: unknown): boolean {
    const message = err instanceof Error ? err.message : String(err);
    return message.includes("Received an instance of Object");
  }

  private async clearStoredSession(accountId: string): Promise<void> {
    this.sessions.delete(accountId);
    await this.supabase.from("wa_sessions").delete().eq("wa_account_id", accountId);
    await updateAccountStatus(this.supabase, accountId, "disconnected");
    logger.warn({ accountId }, "Cleared corrupt WhatsApp session — link again with a fresh QR");
  }

  async bootstrap(): Promise<void> {
    const { data: accounts, error } = await this.supabase
      .from("wa_accounts")
      .select("id, session_status")
      .in("session_status", ["connected", "connecting", "qr_pending"]);

    if (error) {
      logger.error({ err: error }, "Failed to load accounts for bootstrap");
      return;
    }

    for (const account of accounts ?? []) {
      const accountId = account.id as string;
      logger.info({ accountId }, "Restoring WhatsApp session");
      try {
        await this.connect(accountId);
      } catch (err) {
        logger.error({ err, accountId }, "Bootstrap connect failed");
        if (this.isCorruptSessionError(err)) {
          await this.clearStoredSession(accountId);
        }
      }
    }
  }

  async connect(accountId: string): Promise<{ status: WaSessionStatus; qr?: string | null }> {
    const inFlight = this.connectLocks.get(accountId);
    if (inFlight) return inFlight;

    const promise = this.startConnect(accountId);
    this.connectLocks.set(accountId, promise);
    try {
      return await promise;
    } finally {
      this.connectLocks.delete(accountId);
    }
  }

  private clearReconnectTimer(entry: SessionEntry) {
    if (entry.reconnectTimer) {
      clearTimeout(entry.reconnectTimer);
      entry.reconnectTimer = undefined;
    }
  }

  private endSocket(entry: SessionEntry) {
    const socket = entry.socket;
    entry.socket = null;
    if (!socket) return;
    try {
      socket.end(undefined);
    } catch {
      // ignore teardown errors
    }
  }

  private queueCredsSave(entry: SessionEntry) {
    if (!entry.auth) return entry.credsSaveChain;
    entry.credsSaveChain = entry.credsSaveChain
      .then(() => entry.auth!.saveCreds())
      .catch((err) => {
        logger.error({ err, accountId: entry.accountId }, "saveCreds failed");
      });
    return entry.credsSaveChain;
  }

  private async awaitCredsSave(entry: SessionEntry) {
    try {
      await entry.credsSaveChain;
    } catch {
      // logged in queueCredsSave
    }
  }

  private async backfillContactProfiles(entry: SessionEntry, socket: WASocket) {
    const { data: chats, error } = await this.supabase
      .from("wa_chats")
      .select("jid")
      .eq("wa_account_id", entry.accountId)
      .eq("is_group", false)
      .eq("is_archived", false)
      .order("last_message_at", { ascending: false })
      .limit(40);

    if (error) {
      logger.warn({ err: error, accountId: entry.accountId }, "Contact backfill skipped");
      return;
    }

    for (const row of chats ?? []) {
      this.queueProfileSync(entry, socket, row.jid as string);
    }
  }

  /**
   * Collapse an @lid jid to its PN (@s.whatsapp.net) form so a contact never
   * spawns two chats. Prefers the cheap remoteJidAlt hint, then the socket's
   * LID mapping store.
   */
  private async normalizeJidLive(
    socket: WASocket,
    jid: string | null | undefined,
    alt?: string | null,
  ): Promise<string | null> {
    if (!jid) return jid ?? null;
    if (!jid.endsWith("@lid")) return jid;
    if (alt?.endsWith("@s.whatsapp.net")) return alt;
    try {
      const pn = await socket.signalRepository.lidMapping.getPNForLID(jid);
      if (pn?.endsWith("@s.whatsapp.net")) return pn;
    } catch {
      // fall through — keep the lid jid
    }
    return jid;
  }

  /**
   * Remove orphan @lid chat rows once. After LID normalization every contact
   * lives under its PN jid; any leftover @lid chat is a duplicate whose
   * messages are re-synced under the PN chat by history sync (FK cascade
   * removes its messages). Safe + idempotent.
   */
  private async purgeLidDuplicateChats(accountId: string): Promise<void> {
    const { error } = await this.supabase
      .from("wa_chats")
      .delete()
      .eq("wa_account_id", accountId)
      .like("jid", "%@lid");
    if (error) {
      logger.warn({ err: error, accountId }, "Failed to purge @lid duplicate chats");
    }
  }

  private queueProfileSync(entry: SessionEntry, socket: WASocket, jid: string | undefined | null) {
    if (!jid || jid.endsWith("@g.us") || jid.endsWith("@broadcast")) return;
    if (entry.profileSyncInFlight.has(jid)) return;
    entry.profileSyncInFlight.add(jid);
    void syncContactProfile(socket, this.supabase, entry.accountId, jid)
      .catch((err) => {
        logger.debug({ err, jid, accountId: entry.accountId }, "Contact profile sync skipped");
      })
      .finally(() => {
        entry.profileSyncInFlight.delete(jid);
      });
  }

  private getOrCreateEntry(accountId: string): SessionEntry {
    const existing = this.sessions.get(accountId);
    if (existing) return existing;

    const entry: SessionEntry = {
      accountId,
      socket: null,
      status: "connecting",
      qrDataUrl: null,
      connecting: false,
      credsSaveChain: Promise.resolve(),
      profileSyncInFlight: new Set(),
    };
    this.sessions.set(accountId, entry);
    return entry;
  }

  private async attachSocket(entry: SessionEntry): Promise<void> {
    if (entry.socket) return;
    if (!entry.auth) {
      throw new Error("Auth state missing for WhatsApp session");
    }

    const { version } = await fetchLatestBaileysVersion();
    const socket = makeWASocket({
      version,
      auth: entry.auth.state,
      logger: pino({ level: "silent" }),
      printQRInTerminal: false,
      syncFullHistory: true,
      markOnlineOnConnect: false,
    });

    entry.socket = socket;
    entry.connecting = true;

    socket.ev.on("creds.update", () => {
      void this.queueCredsSave(entry);
    });

    socket.ev.on("connection.update", async (update) => {
      if (entry.socket !== socket) return;

      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        entry.status = "qr_pending";
        entry.qrDataUrl = await QRCode.toDataURL(qr, { margin: 1, width: 280 });
        await updateAccountStatus(this.supabase, entry.accountId, "qr_pending");
      }

      if (connection === "open") {
        entry.status = "connected";
        entry.qrDataUrl = null;
        entry.connecting = false;
        const phone = socket.user?.id?.split(":")[0]?.split("@")[0] ?? undefined;
        await updateAccountStatus(this.supabase, entry.accountId, "connected", {
          phone,
          last_seen_at: new Date().toISOString(),
        });
        logger.info({ accountId: entry.accountId, phone }, "WhatsApp connected");
        await this.purgeLidDuplicateChats(entry.accountId);
        void this.backfillContactProfiles(entry, socket);
      }

      if (connection === "close") {
        entry.connecting = false;
        const statusCode = (lastDisconnect?.error as Boom | undefined)?.output?.statusCode;
        const loggedOut = statusCode === DisconnectReason.loggedOut;

        const closeMessage = (lastDisconnect?.error as Error | undefined)?.message;
        logger.warn(
          {
            accountId: entry.accountId,
            statusCode,
            message: closeMessage,
          },
          "WhatsApp connection closed",
        );

        await this.awaitCredsSave(entry);
        this.endSocket(entry);

        if (this.isCorruptSessionError(lastDisconnect?.error)) {
          this.clearReconnectTimer(entry);
          entry.auth = undefined;
          await this.clearStoredSession(entry.accountId);
          return;
        }

        if (loggedOut) {
          this.clearReconnectTimer(entry);
          entry.status = "disconnected";
          entry.auth = undefined;
          this.sessions.delete(entry.accountId);
          await updateAccountStatus(this.supabase, entry.accountId, "disconnected");
          await this.supabase.from("wa_sessions").delete().eq("wa_account_id", entry.accountId);
          logger.info({ accountId: entry.accountId }, "WhatsApp logged out");
          return;
        }

        entry.status = "connecting";
        await updateAccountStatus(this.supabase, entry.accountId, "connecting");

        const delay = statusCode === DisconnectReason.restartRequired ? 500 : 3000;
        this.clearReconnectTimer(entry);
        entry.reconnectTimer = setTimeout(() => {
          entry.reconnectTimer = undefined;
          this.attachSocket(entry).catch((err) =>
            logger.error({ err, accountId: entry.accountId }, "Reconnect failed"),
          );
        }, delay);
      }
    });

    socket.ev.on("messages.upsert", async ({ messages, type }) => {
      if (entry.socket !== socket) return;
      if (type !== "notify" && type !== "append") return;
      for (const msg of messages) {
        try {
          const canonicalJid = await this.normalizeJidLive(
            socket,
            msg.key.remoteJid,
            msg.key.remoteJidAlt,
          );
          const chatId = await upsertChatFromMessage(
            this.supabase,
            entry.accountId,
            msg,
            canonicalJid ?? undefined,
          );
          this.queueProfileSync(entry, socket, canonicalJid);
          if (chatId) {
            const row = await upsertMessage(this.supabase, chatId, msg);
            if (row) {
              void processMessageMedia(
                socket,
                this.supabase,
                entry.accountId,
                chatId,
                row.id,
                msg,
                row.message_type,
                this.env,
              );
            }
          }
        } catch (err) {
          logger.error({ err, accountId: entry.accountId }, "Failed to sync message");
        }
      }
    });

    socket.ev.on("messages.update", async (updates) => {
      if (entry.socket !== socket) return;
      for (const update of updates) {
        try {
          const waMessageId = update.key.id;
          const remoteJid = await this.normalizeJidLive(
            socket,
            update.key.remoteJid,
            update.key.remoteJidAlt,
          );
          if (!waMessageId || !remoteJid) continue;

          const { data: chat } = await this.supabase
            .from("wa_chats")
            .select("id")
            .eq("wa_account_id", entry.accountId)
            .eq("jid", remoteJid)
            .maybeSingle();

          if (!chat?.id) continue;

          let status: "sent" | "delivered" | "read" | "failed" = "sent";
          if (update.update?.status === 4) status = "read";
          else if (update.update?.status === 3) status = "delivered";
          else if (update.update?.status === 2) status = "sent";

          await updateMessageStatus(this.supabase, chat.id as string, waMessageId, status);
        } catch (err) {
          logger.error({ err, accountId: entry.accountId }, "Failed to sync message status");
        }
      }
    });

    socket.ev.on("contacts.upsert", async (contacts) => {
      if (entry.socket !== socket) return;
      for (const contact of contacts) {
        try {
          const canonicalId = await this.normalizeJidLive(socket, contact.id);
          await upsertContact(this.supabase, entry.accountId, {
            ...contact,
            id: canonicalId ?? contact.id,
          });
          this.queueProfileSync(entry, socket, canonicalId);
        } catch (err) {
          logger.error({ err, accountId: entry.accountId }, "Failed to sync contact");
        }
      }
    });

    socket.ev.on("contacts.update", async (updates) => {
      if (entry.socket !== socket) return;
      for (const contact of updates) {
        try {
          if (!contact.id || (!contact.name && !contact.notify)) continue;
          const canonicalId = await this.normalizeJidLive(socket, contact.id);
          await upsertContact(this.supabase, entry.accountId, {
            ...contact,
            id: canonicalId ?? contact.id,
          });
        } catch (err) {
          logger.error({ err, accountId: entry.accountId }, "Failed to update contact");
        }
      }
    });

    // Bulk backfill: the user's existing chat list, contacts, and past messages.
    // Fires in chunks after connect; each chunk is idempotent.
    socket.ev.on("messaging-history.set", async (payload) => {
      if (entry.socket !== socket) return;
      try {
        const result = await applyHistorySync(
          this.supabase,
          entry.accountId,
          {
            chats: payload.chats ?? [],
            contacts: payload.contacts ?? [],
            messages: payload.messages ?? [],
            lidPnMappings: payload.lidPnMappings ?? [],
          },
          (lids) => socket.signalRepository.lidMapping.getPNsForLIDs(lids),
        );
        logger.info(
          {
            accountId: entry.accountId,
            ...result,
            isLatest: payload.isLatest,
            progress: payload.progress,
          },
          "History sync chunk ingested",
        );
        // Pull avatars/profile names for the newly created chats.
        void this.backfillContactProfiles(entry, socket);
      } catch (err) {
        logger.error({ err, accountId: entry.accountId }, "Failed to ingest history sync");
      }
    });
  }

  private async startConnect(
    accountId: string,
  ): Promise<{ status: WaSessionStatus; qr?: string | null }> {
    const encryptionKey = this.env.WA_SESSION_ENCRYPTION_KEY;
    if (!encryptionKey) {
      throw new Error("WA_SESSION_ENCRYPTION_KEY is required to connect WhatsApp accounts.");
    }

    const entry = this.getOrCreateEntry(accountId);
    this.clearReconnectTimer(entry);

    if (entry.socket) {
      return { status: entry.status, qr: entry.qrDataUrl };
    }
    if (entry.connecting) {
      return { status: entry.status, qr: entry.qrDataUrl };
    }

    entry.status = "connecting";
    entry.connecting = true;
    await updateAccountStatus(this.supabase, accountId, "connecting");

    if (!entry.auth) {
      entry.auth = await useSupabaseAuthState(accountId, this.supabase, encryptionKey);
    }

    try {
      await this.attachSocket(entry);
    } catch (err) {
      entry.connecting = false;
      if (this.isCorruptSessionError(err)) {
        entry.auth = undefined;
        await this.clearStoredSession(accountId);
      }
      throw err;
    }

    return {
      status: entry.status,
      qr: entry.qrDataUrl,
    };
  }

  async disconnect(accountId: string): Promise<void> {
    const entry = this.sessions.get(accountId);
    if (entry) {
      this.clearReconnectTimer(entry);
      if (entry.socket) {
        try {
          await entry.socket.logout();
        } catch {
          this.endSocket(entry);
        }
      }
    }
    this.sessions.delete(accountId);
    await updateAccountStatus(this.supabase, accountId, "disconnected");
    await this.supabase.from("wa_sessions").delete().eq("wa_account_id", accountId);
  }

  async sendMessage(
    accountId: string,
    jid: string,
    text: string,
    quoted?: { waMessageId: string; fromMe: boolean; body?: string },
  ): Promise<{ waMessageId: string }> {
    const socket = this.getSocket(accountId);
    if (!socket) throw new Error("Account not connected");

    const quotedMessage = quoted
      ? {
          key: {
            id: quoted.waMessageId,
            fromMe: quoted.fromMe,
            remoteJid: jid,
          },
          message: {
            conversation: quoted.body ?? "",
          },
          messageTimestamp: Math.floor(Date.now() / 1000),
        }
      : undefined;

    const result = await socket.sendMessage(
      jid,
      { text },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      quotedMessage ? ({ quoted: quotedMessage } as any) : undefined,
    );
    const waMessageId = result?.key.id;
    if (!waMessageId) throw new Error("Failed to send message");

    const chatId = await upsertChatFromMessage(this.supabase, accountId, result);
    if (chatId) await upsertMessage(this.supabase, chatId, result, "sent");
    // Outbound text — no media processing

    return { waMessageId };
  }

  async markRead(accountId: string, jid: string): Promise<void> {
    const { data: chat } = await this.supabase
      .from("wa_chats")
      .select("id")
      .eq("wa_account_id", accountId)
      .eq("jid", jid)
      .maybeSingle();

    if (chat?.id) {
      await this.supabase.from("wa_chats").update({ unread_count: 0 }).eq("id", chat.id);
    }
  }
}
