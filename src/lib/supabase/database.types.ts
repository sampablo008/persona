export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type WaSessionStatus =
  | "disconnected"
  | "connecting"
  | "qr_pending"
  | "connected";

export type WaMessageType =
  | "text"
  | "image"
  | "audio"
  | "video"
  | "document"
  | "sticker"
  | "reaction"
  | "other";

export type WaMessageStatus = "pending" | "sent" | "delivered" | "read" | "failed";

type Timestamps = {
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string | null;
          full_name: string | null;
          avatar_url: string | null;
          role: string;
        } & Timestamps;
        Insert: {
          id: string;
          email?: string | null;
          full_name?: string | null;
          avatar_url?: string | null;
          role?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      usage_daily: {
        Row: {
          user_id: string;
          day: string;
          suggestions_count: number;
          cost_usd: number;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          day?: string;
          suggestions_count?: number;
          cost_usd?: number;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["usage_daily"]["Insert"]>;
        Relationships: [];
      };
      wa_accounts: {
        Row: {
          id: string;
          user_id: string;
          phone: string | null;
          display_name: string | null;
          default_persona_id: string | null;
          session_status: WaSessionStatus;
          last_seen_at: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          user_id: string;
          phone?: string | null;
          display_name?: string | null;
          default_persona_id?: string | null;
          session_status?: WaSessionStatus;
          last_seen_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["wa_accounts"]["Insert"]>;
        Relationships: [];
      };
      wa_sessions: {
        Row: {
          id: string;
          wa_account_id: string;
          creds_encrypted: string;
          keys_encrypted: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          wa_account_id: string;
          creds_encrypted: string;
          keys_encrypted?: string | null;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["wa_sessions"]["Insert"]>;
        Relationships: [];
      };
      wa_contacts: {
        Row: {
          id: string;
          wa_account_id: string;
          jid: string;
          name: string | null;
          push_name: string | null;
          avatar_url: string | null;
        } & Timestamps;
        Insert: {
          id?: string;
          wa_account_id: string;
          jid: string;
          name?: string | null;
          push_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["wa_contacts"]["Insert"]>;
        Relationships: [];
      };
      wa_chats: {
        Row: {
          id: string;
          wa_account_id: string;
          jid: string;
          is_group: boolean;
          title: string | null;
          unread_count: number;
          last_message_at: string | null;
          last_message_preview: string | null;
          persona_id: string | null;
          ai_enabled: boolean;
          is_archived: boolean;
        } & Timestamps;
        Insert: {
          id?: string;
          wa_account_id: string;
          jid: string;
          is_group?: boolean;
          title?: string | null;
          unread_count?: number;
          last_message_at?: string | null;
          last_message_preview?: string | null;
          persona_id?: string | null;
          ai_enabled?: boolean;
          is_archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["wa_chats"]["Insert"]>;
        Relationships: [];
      };
      wa_messages: {
        Row: {
          id: string;
          chat_id: string;
          wa_message_id: string;
          from_me: boolean;
          body: string | null;
          media_url: string | null;
          media_mime: string | null;
          message_type: WaMessageType;
          quoted_wa_message_id: string | null;
          timestamp: string;
          status: WaMessageStatus;
          transcript: string | null;
          translation_en: string | null;
          translated_lang: string | null;
          translated_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          chat_id: string;
          wa_message_id: string;
          from_me?: boolean;
          body?: string | null;
          media_url?: string | null;
          media_mime?: string | null;
          message_type?: WaMessageType;
          quoted_wa_message_id?: string | null;
          timestamp: string;
          status?: WaMessageStatus;
          transcript?: string | null;
          translation_en?: string | null;
          translated_lang?: string | null;
          translated_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["wa_messages"]["Insert"]>;
        Relationships: [];
      };
      ai_suggestions: {
        Row: {
          id: string;
          message_id: string;
          suggestions: Json;
          model: string | null;
          persona_id: string | null;
          persona_name: string | null;
          selected_index: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          message_id: string;
          suggestions: Json;
          model?: string | null;
          persona_id?: string | null;
          persona_name?: string | null;
          selected_index?: number | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["ai_suggestions"]["Insert"]>;
        Relationships: [];
      };
      ai_settings: {
        Row: {
          user_id: string;
          default_persona_id: string | null;
          model: string | null;
          temperature: number | null;
          language: string | null;
          tone: string | null;
          redact_pii: boolean;
          daily_suggestion_cap: number;
        } & Timestamps;
        Insert: {
          user_id: string;
          default_persona_id?: string | null;
          model?: string | null;
          temperature?: number | null;
          language?: string | null;
          tone?: string | null;
          redact_pii?: boolean;
          daily_suggestion_cap?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["ai_settings"]["Insert"]>;
        Relationships: [];
      };
      wa_audit_log: {
        Row: {
          id: string;
          user_id: string;
          action: string;
          resource_type: string | null;
          resource_id: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          action: string;
          resource_type?: string | null;
          resource_id?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["wa_audit_log"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      user_owns_wa_account: { Args: { account_id: string }; Returns: boolean };
      user_owns_wa_chat: { Args: { chat_id: string }; Returns: boolean };
      is_admin: { Args: Record<string, never>; Returns: boolean };
      increment_suggestion_usage: {
        Args: { p_user_id: string; p_cost_usd?: number };
        Returns: undefined;
      };
    };
    Enums: {
      wa_session_status: WaSessionStatus;
      wa_message_type: WaMessageType;
      wa_message_status: WaMessageStatus;
    };
  };
};
