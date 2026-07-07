/**
 * ETL: Firestore order -> BigQuery row.
 *
 * This is an EVENT-TRIGGERED function (no HTTP, no polling). When a document is
 * CREATED in the `orders` collection, Firestore emits an event, Eventarc routes
 * it here, and this function transforms the order into one analytics row and
 * streams it into BigQuery. That's the OLTP -> OLAP bridge, fully automatic.
 */
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { BigQuery } from '@google-cloud/bigquery';

// One BigQuery client, created once and reused across invocations (same
// cold-start reasoning as our Firestore singleton). It auto-detects the project
// and credentials from the runtime, just like our Firestore client does.
const bigquery = new BigQuery();

const DATASET = 'analytics';
const TABLE = 'order_events';

/**
 * onDocumentCreated wires this function to "a document was created at
 * orders/{orderId}". The {orderId} part is a wildcard captured in event.params.
 * The SDK decodes the Firestore document for us — no protobuf wrangling.
 */
export const streamOrderToBigQuery = onDocumentCreated(
  { document: 'orders/{orderId}', region: 'us-central1' },
  async (event) => {
    // event.data is the newly-created document snapshot (undefined only in edge
    // cases). Guard defensively — a function should never throw on empty input.
    const snapshot = event.data;
    if (!snapshot) {
      console.warn('No snapshot on event; skipping.');
      return;
    }

    const order = snapshot.data();

    // TRANSFORM: reshape the operational order into our analytics row. This is
    // the "T" in ETL. Note the two timestamps:
    //   • created_at  = when the order happened (copied from the order) — EVENT time
    //   • ingested_at = when it reached BigQuery (stamped now)        — PROCESSING time
    const row = {
      order_id: event.params.orderId, // the {orderId} wildcard from the path
      customer_id: order.customerId ?? null,
      total_cents: order.totalCents ?? null,
      status: order.status ?? null,
      created_at: order.createdAt ?? null, // ISO string; BigQuery TIMESTAMP accepts ISO 8601
      ingested_at: new Date().toISOString(),
    };

    // LOAD: stream the row into BigQuery (the "L" in ETL). insert() takes an
    // array of rows, so we can batch — here it's just one per order event.
    await bigquery.dataset(DATASET).table(TABLE).insert([row]);
    console.log(`Streamed order ${row.order_id} -> ${DATASET}.${TABLE}`);
  }
);
