import { Router } from "express";
import multer from "multer";
import { RefineRequestSchema, type Iteration } from "@shared/types";
import { config } from "../config";
import {
  requireAuth,
  optionalAuth,
  type AuthenticatedRequest,
} from "../middleware/requireAuth";
import {
  toPublicSession,
  type ISessionRepository,
  type StoredSession,
} from "../repositories/sessionRepo";
import type { IAiService } from "../services/aiService";
import { isSupportedDocument, parseDocument } from "../services/documentParser";

function canAccessSession(session: StoredSession, userId: string): boolean {
  return Boolean(session.isSeeded) || session.ownerUserId === userId;
}

export function createSessionsRouter(
  repo: ISessionRepository,
  aiService: IAiService,
): Router {
  const router = Router();

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: config.maxUploadBytes },
    fileFilter: (_req, file, cb) => {
      if (isSupportedDocument(file.mimetype, file.originalname)) {
        cb(null, true);
      } else {
        cb(new Error("Unsupported file type. Only PDF, DOCX, and TXT files are accepted."));
      }
    },
  });

  router.get("/sessions", optionalAuth, async (req, res, next) => {
    try {
      const userId = (req as AuthenticatedRequest).user.id;
      const sessions = await repo.listAll();
      const visible = sessions.filter((s) => canAccessSession(s, userId));
      res.json(visible.map(toPublicSession));
    } catch (err) {
      next(err);
    }
  });

  router.get("/sessions/mine", requireAuth, async (req, res, next) => {
    try {
      const userId = (req as AuthenticatedRequest).user.id;
      const sessions = await repo.listAll();
      const visible = sessions.filter((s) => canAccessSession(s, userId));
      res.json(visible.map(toPublicSession));
    } catch (err) {
      next(err);
    }
  });

  router.post("/sessions", requireAuth, async (req, res, next) => {
    try {
      const userId = (req as AuthenticatedRequest).user.id;
      const created = await repo.create(userId);
      res.status(201).json(toPublicSession(created));
    } catch (err) {
      next(err);
    }
  });

  router.get("/sessions/:sessionId", optionalAuth, async (req, res, next) => {
    try {
      const session = await repo.getById(String(req.params.sessionId));
      if (!session) {
        res.status(404).json({ error: "Session not found" });
        return;
      }
      res.json(toPublicSession(session));
    } catch (err) {
      next(err);
    }
  });

  router.delete("/sessions/:sessionId", requireAuth, async (req, res, next) => {
    try {
      const sessionId = String(req.params.sessionId);
      const session = await repo.getById(sessionId);
      if (!session) {
        res.status(404).json({ error: "Session not found" });
        return;
      }

      const userId = (req as AuthenticatedRequest).user.id;
      if (!session.isSeeded && session.ownerUserId !== userId) {
        res.status(403).json({ error: "Only the session owner can delete this session" });
        return;
      }

      await repo.delete(sessionId);
      res.json({ deleted: true });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    "/sessions/:sessionId/upload",
    requireAuth,
    upload.single("file"),
    async (req, res) => {
      try {
        const sessionId = String(req.params.sessionId);
        const session = await repo.getById(sessionId);
        if (!session) {
          res.status(404).json({ error: "Session not found" });
          return;
        }

        const userId = (req as AuthenticatedRequest).user.id;
        if (!session.isSeeded && session.ownerUserId !== userId) {
          res.status(403).json({ error: "Only the session owner can upload manuscripts" });
          return;
        }

        const file = req.file;
        if (!file) {
          res.status(400).json({ error: "No manuscript file provided" });
          return;
        }

        const text = await parseDocument(file.buffer, file.mimetype, file.originalname);
        const parsedSummary = await aiService.analyzeManuscript(text, file.originalname);

        const updated = await repo.update(sessionId, {
          title: parsedSummary.title,
          documentName: file.originalname,
          documentText: text,
          parsedSummary,
          iterations: [],
          currentIteration: 0,
        });

        res.json(toPublicSession(updated!));
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Document upload failed";
        res.status(400).json({ error: message });
      }
    },
  );

  router.post("/sessions/:sessionId/generate", requireAuth, async (req, res, next) => {
    try {
      const sessionId = String(req.params.sessionId);
      const session = await repo.getById(sessionId);
      if (!session) {
        res.status(404).json({ error: "Session not found" });
        return;
      }

      const userId = (req as AuthenticatedRequest).user.id;
      if (!session.isSeeded && session.ownerUserId !== userId) {
        res.status(403).json({ error: "Only the session owner can generate abstracts" });
        return;
      }

      if (!session.parsedSummary) {
        res.status(400).json({ error: "Please upload a manuscript before generating." });
        return;
      }

      const iterations = [...(session.iterations ?? [])];
      const nextIndex = iterations.length;
      const { svgMarkup, styleNotes } = await aiService.generateAbstract(
        session.parsedSummary,
        null,
        nextIndex,
      );

      const newIteration: Iteration = {
        index: nextIndex,
        svgMarkup,
        refinementPrompt: null,
        styleNotes,
        createdAt: new Date().toISOString(),
      };
      iterations.push(newIteration);

      const updated = await repo.update(sessionId, {
        iterations,
        currentIteration: newIteration.index,
      });

      res.json(toPublicSession(updated!));
    } catch (err) {
      next(err);
    }
  });

  router.post("/sessions/:sessionId/refine", requireAuth, async (req, res, next) => {
    try {
      const parsedBody = RefineRequestSchema.safeParse(req.body);
      if (!parsedBody.success) {
        res.status(400).json({
          error: parsedBody.error.issues[0]?.message || "Invalid refinement request",
        });
        return;
      }

      const sessionId = String(req.params.sessionId);
      const session = await repo.getById(sessionId);
      if (!session) {
        res.status(404).json({ error: "Session not found" });
        return;
      }

      const userId = (req as AuthenticatedRequest).user.id;
      if (!session.isSeeded && session.ownerUserId !== userId) {
        res.status(403).json({ error: "Only the session owner can refine this session" });
        return;
      }

      if (!session.parsedSummary || session.iterations.length === 0) {
        res.status(400).json({ error: "Generate an initial graphical abstract before refining." });
        return;
      }

      const iterations = [...session.iterations];
      const nextIndex = iterations.length;
      const { svgMarkup, styleNotes } = await aiService.generateAbstract(
        session.parsedSummary,
        parsedBody.data.prompt,
        nextIndex,
      );

      const newIteration: Iteration = {
        index: nextIndex,
        svgMarkup,
        refinementPrompt: parsedBody.data.prompt,
        styleNotes,
        createdAt: new Date().toISOString(),
      };
      iterations.push(newIteration);

      const updated = await repo.update(sessionId, {
        iterations,
        currentIteration: newIteration.index,
      });

      res.json(toPublicSession(updated!));
    } catch (err) {
      next(err);
    }
  });

  router.get(
    "/sessions/:sessionId/iterations/:iterationIndex/download",
    optionalAuth,
    async (req, res, next) => {
      try {
        const session = await repo.getById(String(req.params.sessionId));
        if (!session) {
          res.status(404).json({ error: "Session not found" });
          return;
        }

        const idx = Number(req.params.iterationIndex);
        if (!Number.isInteger(idx) || idx < 0 || idx >= session.iterations.length) {
          res.status(404).json({ error: "Iteration not found" });
          return;
        }

        const iteration = session.iterations[idx];
        res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="graphical-abstract-v${iteration.index + 1}.svg"`,
        );
        res.send(iteration.svgMarkup);
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}
