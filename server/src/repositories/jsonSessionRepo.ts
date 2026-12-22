import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import type { ISessionRepository, StoredSession } from "./sessionRepo";

export class JsonSessionRepository implements ISessionRepository {
  private readonly storePath: string;
  private readonly seedPath: string;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(dataDir: string) {
    this.storePath = path.join(dataDir, "sessions.json");
    this.seedPath = path.join(dataDir, "seed-sessions.json");
  }

  private async ensureStoreExists(): Promise<void> {
    try {
      await fs.access(this.storePath);
    } catch {
      await fs.mkdir(path.dirname(this.storePath), { recursive: true });
      try {
        const seedRaw = await fs.readFile(this.seedPath, "utf-8");
        await fs.writeFile(this.storePath, seedRaw, "utf-8");
      } catch {
        await fs.writeFile(this.storePath, "[]", "utf-8");
      }
    }
  }

  private async readAll(): Promise<StoredSession[]> {
    await this.ensureStoreExists();
    const raw = await fs.readFile(this.storePath, "utf-8");
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as StoredSession[]) : [];
    } catch {
      return [];
    }
  }

  private writeAll(sessions: StoredSession[]): Promise<void> {
    const payload = JSON.stringify(sessions, null, 2);
    const next = this.writeQueue.then(async () => {
      await fs.mkdir(path.dirname(this.storePath), { recursive: true });
      const tmpPath = `${this.storePath}.tmp`;
      await fs.writeFile(tmpPath, payload, "utf-8");
      await fs.rename(tmpPath, this.storePath);
    });
    this.writeQueue = next.catch(() => {});
    return next;
  }

  async listAll(): Promise<StoredSession[]> {
    const all = await this.readAll();
    return [...all].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  async listByOwner(ownerUserId: string): Promise<StoredSession[]> {
    const all = await this.listAll();
    return all.filter((s) => s.ownerUserId === ownerUserId);
  }

  async getById(id: string): Promise<StoredSession | null> {
    const all = await this.readAll();
    return all.find((s) => s.id === id) ?? null;
  }

  async create(ownerUserId: string): Promise<StoredSession> {
    const all = await this.readAll();
    const newSession: StoredSession = {
      id: crypto.randomUUID(),
      ownerUserId,
      title: null,
      documentName: null,
      documentText: null,
      parsedSummary: null,
      isSeeded: false,
      iterations: [],
      currentIteration: 0,
      createdAt: new Date().toISOString(),
    };
    all.unshift(newSession);
    await this.writeAll(all);
    return newSession;
  }

  async update(id: string, patch: Partial<StoredSession>): Promise<StoredSession | null> {
    const all = await this.readAll();
    const idx = all.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    const updated: StoredSession = {
      ...all[idx],
      ...patch,
      id: all[idx].id,
      ownerUserId: all[idx].ownerUserId,
    };
    all[idx] = updated;
    await this.writeAll(all);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const all = await this.readAll();
    const filtered = all.filter((s) => s.id !== id);
    if (filtered.length === all.length) return false;
    await this.writeAll(filtered);
    return true;
  }

  async resetToSeed(): Promise<StoredSession[]> {
    const seedRaw = await fs.readFile(this.seedPath, "utf-8");
    const seeded = JSON.parse(seedRaw) as StoredSession[];
    await this.writeAll(seeded);
    return seeded;
  }
}
