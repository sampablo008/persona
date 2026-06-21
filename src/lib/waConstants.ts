/** Max WhatsApp accounts per user (unofficial API — keep low to reduce ban risk). */
export const MAX_WA_ACCOUNTS_PER_USER = 5;

export const WA_ACCOUNT_STORAGE_KEY = "wa_selected_account_id";

export const WA_TOS_ACCEPTED_KEY = "wa_tos_accepted_v1";

/** Outbound WhatsApp messages per account per minute. */
export const WA_SEND_LIMIT_PER_MINUTE = 20;

/** AI suggestion generations per user per day (UTC). */
export const WA_DAILY_SUGGESTION_CAP_DEFAULT = 200;

/** Min seconds between suggestion generations for same message (anti-spam). */
export const WA_SUGGESTION_COOLDOWN_SECONDS = 10;

/** Cached AI suggestions TTL in Redis (7 days). */
export const WA_SUGGESTION_TTL_SECONDS = 7 * 24 * 60 * 60;
