import { Router } from "express";
import type { ISessionRepository } from "../repositories/sessionRepo";
import { toPublicSession } from "../repositories/sessionRepo";
import { requireAuth } from "../middleware/requireAuth";

export function createDemoRouter(repo: ISessionRepository): Router {
  const router = Router();

  router.post("/demo/reset", requireAuth, async (_req, res, next) => {
    try {
      const seeded = await repo.resetToSeed();
      res.json({
        reset: true,
        count: seeded.length,
        sessions: seeded.map(toPublicSession),
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
