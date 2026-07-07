/**
 * DATAFIX-1 — rename product category 'electronics' -> 'consumer-electronics'.
 *
 * Two modes (pass exactly one):
 *   --datafix      snapshot the affected docs to a backup file, then apply the change
 *   --datarestore  revert using that backup, then delete the backup
 *
 * The TARGET database is chosen by environment (never guessed):
 *   • FIRESTORE_EMULATOR_HOST set      -> the local emulator (safe: your "staging")
 *   • otherwise + GOOGLE_CLOUD_PROJECT -> REAL cloud Firestore (your "prod")
 *   • neither                          -> refuse to run (see the guard below)
 */
import { Firestore } from '@google-cloud/firestore';
import { readFile, writeFile, rm, mkdir } from 'node:fs/promises';

const COLLECTION = 'products';
const OLD_CATEGORY = 'electronics';
const NEW_CATEGORY = 'consumer-electronics';
const BACKUP_DIR = 'backups';
const BACKUP_PATH = `${BACKUP_DIR}/datafix-1-backup.json`;

/** One snapshotted document — enough to roll the change back precisely. */
interface BackupRecord {
  id: string; // the REAL Firestore document id (taken from the snapshot, not the data)
  category: string; // the value we're about to overwrite
}

// --- 1. Which mode? ----------------------------------------------------------
const mode = process.argv.slice(2).find((a) => a === '--datafix' || a === '--datarestore');
if (!mode) {
  console.error('Usage: tsx datafix-1.ts <--datafix | --datarestore>');
  process.exit(1);
}

// --- 2. Which database? (announce it loudly, and refuse if ambiguous) --------
const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST;
let db: Firestore;
if (emulatorHost) {
  console.log(`Target: EMULATOR at ${emulatorHost}`);
  db = new Firestore({ projectId: 'demo-gcplearning' });
} else {
  // Real cloud. Require an EXPLICIT project so we never hit prod just because
  // someone forgot to point at the emulator. This is the seatbelt.
  const project = process.env.GOOGLE_CLOUD_PROJECT;
  if (!project) {
    console.error(
      'Refusing to run: neither FIRESTORE_EMULATOR_HOST (emulator) nor ' +
        'GOOGLE_CLOUD_PROJECT (cloud) is set. Make the target unambiguous.'
    );
    process.exit(1);
  }
  console.log(`⚠  Target: REAL CLOUD Firestore — project "${project}"`);
  db = new Firestore({ projectId: project });
}

/** True only if a backup file exists AND has content (an empty file = no backup). */
async function backupExists(): Promise<boolean> {
  try {
    return (await readFile(BACKUP_PATH, 'utf8')).trim().length > 0;
  } catch {
    return false; // file doesn't exist
  }
}

// --- 3. The datafix: snapshot, then mutate -----------------------------------
async function runDatafix(): Promise<void> {
  // NEVER overwrite an existing backup — that would destroy our only rollback.
  // Re-running is only allowed after a --datarestore (which deletes the backup).
  if (await backupExists()) {
    console.error(
      `A backup already exists at ${BACKUP_PATH}. Refusing to overwrite it.\n` +
        'Run --datarestore first, or delete the backup, before re-applying.'
    );
    process.exit(1);
  }

  const snap = await db.collection(COLLECTION).where('category', '==', OLD_CATEGORY).get();
  // Capture the id from the SNAPSHOT (doc.id), not from the document data — the
  // Firestore doc id is separate from its fields, so this works for any schema.
  const backup: BackupRecord[] = snap.docs.map((doc) => ({
    id: doc.id,
    category: doc.get('category'),
  }));

  console.log(`Found ${backup.length} '${OLD_CATEGORY}' product(s).`);
  if (backup.length === 0) {
    console.log('Nothing to change.');
    return;
  }

  // Write the backup BEFORE mutating — it is the rollback source of truth.
  await mkdir(BACKUP_DIR, { recursive: true });
  await writeFile(BACKUP_PATH, JSON.stringify(backup, null, 2));
  console.log(`Backup of ${backup.length} doc(s) written to ${BACKUP_PATH}.`);

  // Apply ALL updates in ONE atomic batch: create it ONCE, queue each update,
  // commit ONCE. (A batch caps at 500 ops; for a bigger fix you'd chunk it.)
  const batch = db.batch();
  for (const rec of backup) {
    batch.update(db.collection(COLLECTION).doc(rec.id), { category: NEW_CATEGORY });
  }
  await batch.commit();

  console.log(`Datafix complete: ${backup.length} product(s) -> '${NEW_CATEGORY}'.`);
}

// --- 4. The datarestore: revert from the backup, then remove it --------------
async function runDatarestore(): Promise<void> {
  if (!(await backupExists())) {
    console.error(`No backup at ${BACKUP_PATH}; nothing to restore.`);
    process.exit(1);
  }

  const backup: BackupRecord[] = JSON.parse(await readFile(BACKUP_PATH, 'utf8'));
  console.log(`Restoring ${backup.length} product(s) from ${BACKUP_PATH}...`);

  const batch = db.batch();
  for (const rec of backup) {
    batch.update(db.collection(COLLECTION).doc(rec.id), { category: rec.category });
  }
  await batch.commit();

  // Backup has done its job — delete it so a fresh datafix is allowed to run.
  await rm(BACKUP_PATH, { force: true });
  console.log('Restore complete; backup removed.');
}

// --- 5. Run the chosen mode, failing loudly ----------------------------------
try {
  if (mode === '--datafix') await runDatafix();
  else await runDatarestore();
} catch (err) {
  console.error('Operation failed:', err);
  process.exit(1);
}
