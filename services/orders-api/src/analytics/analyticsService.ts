/**
 * analyticsService.ts — the read-side analytics, powered by BigQuery.
 *
 * These run SQL aggregations over the `analytics.order_events` warehouse table
 * (the one the ETL function feeds). This is the OLAP read path — GROUP BY / SUM
 * across all orders, which Firestore can't do. In a "pure" microservices design
 * this would be its own analytics-api service; we colocate it in orders-api to
 * keep the demo to a single backend + one deploy.
 */
import { BigQuery } from '@google-cloud/bigquery';

// One BigQuery client, reused across requests. Auto-detects project + creds from
// the runtime (deployed) or from ADC (locally).
const bigquery = new BigQuery();

// Backticks = a BigQuery table reference (resolved against the client's project).
const TABLE = '`analytics.order_events`';

export interface Summary {
  orders: number;
  revenue_cents: number;
}
export interface StatusBreakdown {
  status: string;
  orders: number;
  revenue_cents: number;
}
export interface DayBreakdown {
  day: string; // 'YYYY-MM-DD'
  orders: number;
  revenue_cents: number;
}

export const analyticsService = {
  /** Totals across every order. */
  async summary(): Promise<Summary> {
    const [rows] = await bigquery.query(
      `SELECT COUNT(*) AS orders, IFNULL(SUM(total_cents), 0) AS revenue_cents FROM ${TABLE}`
    );
    return (rows[0] as Summary) ?? { orders: 0, revenue_cents: 0 };
  },

  /** Orders + revenue grouped by order status. */
  async byStatus(): Promise<StatusBreakdown[]> {
    const [rows] = await bigquery.query(
      `SELECT status, COUNT(*) AS orders, SUM(total_cents) AS revenue_cents
       FROM ${TABLE}
       GROUP BY status
       ORDER BY revenue_cents DESC`
    );
    return rows as StatusBreakdown[];
  },

  /** Orders + revenue per calendar day (by event time). */
  async byDay(): Promise<DayBreakdown[]> {
    const [rows] = await bigquery.query(
      `SELECT FORMAT_DATE('%Y-%m-%d', DATE(created_at)) AS day,
              COUNT(*) AS orders,
              SUM(total_cents) AS revenue_cents
       FROM ${TABLE}
       GROUP BY day
       ORDER BY day`
    );
    return rows as DayBreakdown[];
  },
};
