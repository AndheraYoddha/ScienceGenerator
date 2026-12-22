import type { Iteration, ParsedSummary, Session } from "@shared/types";

export interface StoredSession {
  id: string;
  ownerUserId: string;
  title?: string | null;
  documentName: string | null;
  documentText: string | null;
  parsedSummary: ParsedSummary | null;
  isSeeded?: boolean;
  iterations: Iteration[];
  currentIteration: number;
  createdAt: string;
}

/**
 * Strip internal-only fields (raw documentText and parsedSummary)
 * before sending a session object to the client.
 */
export function toPublicSession(s: StoredSession): Session {
  return {
    id: s.id,
    ownerUserId: s.ownerUserId,
    title: s.title ?? s.parsedSummary?.title ?? null,
    documentName: s.documentName,
    hasDocument: Boolean(s.documentText || s.parsedSummary),
    isSeeded: Boolean(s.isSeeded),
    iterations: s.iterations ?? [],
    currentIteration: s.currentIteration ?? 0,
    createdAt: s.createdAt,
  };
}

/**
 * Repository interface — swap jsonSessionRepo for a Postgres/Drizzle
 * implementation later without changing any route handlers.
 */
export interface ISessionRepository {
  listByOwner(ownerUserId: string): Promise<StoredSession[]>;
  listAll(): Promise<StoredSession[]>;
  getById(id: string): Promise<StoredSession | null>;
  create(ownerUserId: string): Promise<StoredSession>;
  update(id: string, patch: Partial<StoredSession>): Promise<StoredSession | null>;
  delete(id: string): Promise<boolean>;
  resetToSeed(): Promise<StoredSession[]>;
}
