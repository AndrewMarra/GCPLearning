/**
 * firestore.ts — creates the ONE Firestore client this service uses.
 *
 * This is the single most important file for understanding "local vs cloud",
 * so read the big comment below carefully.
 */
import { Firestore } from '@google-cloud/firestore';

// Create a single, shared client and reuse it everywhere (a "singleton").
// WHY once? Each client holds a connection pool to the database. Creating a new
// Firestore on every request would leak connections and be slow. One per
// process is the correct pattern.
export const db = new Firestore({
  // In a deployed Cloud Function, the project id is auto-detected from the
  // runtime. Locally there's nothing to detect, so we fall back to our offline
  // demo project id (the same "demo-gcplearning" the emulator uses).
  projectId: process.env.GCLOUD_PROJECT ?? 'demo-gcplearning',
});

// ---------------------------------------------------------------------------
// HOW THE SAME CODE HITS THE EMULATOR LOCALLY *AND* REAL FIRESTORE IN THE CLOUD
// ---------------------------------------------------------------------------
// The @google-cloud/firestore SDK automatically looks for an environment
// variable named FIRESTORE_EMULATOR_HOST.
//
//   • If it IS set (e.g. "127.0.0.1:8080") → the client talks to your LOCAL
//     emulator. This is what our "start:local" npm script sets.
//   • If it is NOT set (as in a deployed Cloud Function) → the SAME client
//     talks to REAL Firestore, authenticated by the function's identity.
//
// So we never write "if local, use emulator" in our code. An environment
// variable flips it. This is a core cloud-native pattern: behavior changes by
// CONFIGURATION, not by code changes.
if (process.env.FIRESTORE_EMULATOR_HOST) {
  console.log(`[firestore] Using EMULATOR at ${process.env.FIRESTORE_EMULATOR_HOST}`);
} else {
  console.log('[firestore] Using REAL Firestore (no FIRESTORE_EMULATOR_HOST set)');
}
