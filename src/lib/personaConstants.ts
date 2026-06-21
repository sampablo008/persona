/** Max stored persona document (admin upload / paste). */
export const PERSONA_RAW_MAX_CHARS = 65_536;

/** Max stored goal document. */
export const GOAL_RAW_MAX_CHARS = 16_384;

/** Compiled identity block injected every chat turn. */
export const PERSONA_CORE_MAX_CHARS = 2_400;

/** Compiled playbook block injected every chat turn. */
export const GOAL_CORE_MAX_CHARS = 1_200;

/** Persona chunks retrieved per message (RAG). */
export const RAG_CHUNKS_PER_MESSAGE = 2;

/** Target size per stored chunk (~400 tokens). */
export const PERSONA_CHUNK_MAX_CHARS = 1_600;
