import "server-only";

import { createClient } from "@/lib/supabase/server";
import { MAX_WA_ACCOUNTS_PER_USER } from "@/lib/waConstants";
import { waWorkerFetch } from "@/lib/waWorker";
import * as waAccountRepo from "@/repositories/waAccountRepo";
import * as waAuditService from "@/services/waAuditService";
import type { WaAccount } from "@/schemas/wa";
import { CreateWaAccountSchema, UpdateWaAccountSchema } from "@/schemas/wa";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return { supabase, user };
}

export async function listMyAccounts(): Promise<WaAccount[]> {
  const { supabase, user } = await requireUser();
  return waAccountRepo.listAccountsByUserId(supabase, user.id);
}

export async function createMyAccount(input: unknown): Promise<WaAccount> {
  const parsed = CreateWaAccountSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }
  const { supabase, user } = await requireUser();
  const existing = await waAccountRepo.listAccountsByUserId(supabase, user.id);
  if (existing.length >= MAX_WA_ACCOUNTS_PER_USER) {
    throw new Error(`Maximum ${MAX_WA_ACCOUNTS_PER_USER} WhatsApp accounts allowed.`);
  }
  const account = await waAccountRepo.createAccount(
    supabase,
    user.id,
    parsed.data.display_name,
  );
  void waAuditService.logWaEvent(user.id, "account_created", {
    resourceType: "wa_account",
    resourceId: account.id,
  });
  return account;
}

export async function updateMyAccount(
  accountId: string,
  input: unknown,
): Promise<WaAccount> {
  const parsed = UpdateWaAccountSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }
  const account = await getMyAccount(accountId);
  if (!account) throw new Error("Account not found");
  const supabase = await createClient();
  return waAccountRepo.updateAccount(supabase, accountId, parsed.data);
}

export async function getMyAccount(accountId: string): Promise<WaAccount | null> {
  const { supabase, user } = await requireUser();
  const account = await waAccountRepo.getAccountById(supabase, accountId);
  if (!account || account.user_id !== user.id) return null;
  return account;
}

export async function deleteMyAccount(accountId: string): Promise<void> {
  const account = await getMyAccount(accountId);
  if (!account) throw new Error("Account not found");

  try {
    await waWorkerFetch(`/accounts/${accountId}/disconnect`, { method: "POST" });
  } catch {
    // Worker may be offline; still delete from DB
  }

  const { supabase, user } = await requireUser();
  await waAccountRepo.deleteAccount(supabase, accountId);
}

export async function connectAccount(accountId: string) {
  await assertAccountOwner(accountId);
  return waWorkerFetch<{ status: string; qr?: string | null }>(
    `/accounts/${accountId}/connect`,
    { method: "POST" },
  );
}

export async function getAccountQr(accountId: string) {
  await assertAccountOwner(accountId);
  return waWorkerFetch<{ status: string; qr: string | null }>(
    `/accounts/${accountId}/qr`,
  );
}

export async function getAccountStatus(accountId: string) {
  await assertAccountOwner(accountId);
  return waWorkerFetch<{ status: string }>(`/accounts/${accountId}/status`);
}

export async function disconnectAccount(accountId: string) {
  await assertAccountOwner(accountId);
  return waWorkerFetch<{ ok: boolean }>(`/accounts/${accountId}/disconnect`, {
    method: "POST",
  });
}

export async function sendWhatsAppMessage(
  accountId: string,
  jid: string,
  text: string,
) {
  await assertAccountOwner(accountId);
  return waWorkerFetch<{ waMessageId: string }>(`/accounts/${accountId}/send`, {
    method: "POST",
    body: JSON.stringify({ jid, text }),
  });
}

async function assertAccountOwner(accountId: string) {
  const account = await getMyAccount(accountId);
  if (!account) throw new Error("Account not found");
  return account;
}
