/**
 * app.ts — the Express application: our routes + middleware.
 *
 * We keep the Express app in its OWN file (separate from the Cloud Function
 * wrapper in index.ts). Why? So the app is a plain, testable object we could
 * also `app.listen()` or hand to a test tool, independent of how it's deployed.
 */
import express from 'express';
import { db } from './firestore';

export const app = express();

// --- Middleware -----------------------------------------------------------
// express.json() reads the request body and, if it's JSON, parses it into
// req.body for us. Without this, req.body would be undefined on POSTs.
app.use(express.json());

// --- GET /health ----------------------------------------------------------
// A "health check" endpoint. It answers a simple question that humans, load
// balancers, and uptime monitors all ask: "is this service alive?"
//
// Ours is a DEEP health check: it also pings Firestore to confirm the service
// can actually reach its database. (A SHALLOW check would just return "ok"
// without touching dependencies — cheaper, but tells you less.)
app.get('/health', async (_req, res) => {
  try {
    // Trivial, cheap Firestore call just to prove connectivity. It needs no
    // data to exist — it simply lists top-level collections (empty is fine).
    await db.listCollections();
    res.json({
      status: 'ok',
      firestore: 'reachable',
      time: new Date().toISOString(),
    });
  } catch (err) {
    // 503 Service Unavailable = "I'm up, but a dependency I need isn't."
    res.status(503).json({
      status: 'error',
      firestore: 'unreachable',
      message: (err as Error).message,
    });
  }
});
