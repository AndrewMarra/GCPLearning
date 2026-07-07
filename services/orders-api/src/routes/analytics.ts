/**
 * routes/analytics.ts — read-only analytics endpoints (backed by BigQuery).
 *
 * Mounted at /analytics. Each handler just runs a query and returns JSON — the
 * frontend consumes these to draw a dashboard, without ever touching BigQuery
 * directly. (Express 5 forwards any thrown/rejected error to app.ts's handler.)
 */
import { Router } from 'express';
import { analyticsService } from '../analytics/analyticsService';

export const analyticsRouter = Router();

// GET /analytics/summary  -> { orders, revenue_cents }
analyticsRouter.get('/summary', async (_req, res) => {
  res.json(await analyticsService.summary());
});

// GET /analytics/by-status -> [{ status, orders, revenue_cents }]
analyticsRouter.get('/by-status', async (_req, res) => {
  res.json(await analyticsService.byStatus());
});

// GET /analytics/by-day    -> [{ day, orders, revenue_cents }]
analyticsRouter.get('/by-day', async (_req, res) => {
  res.json(await analyticsService.byDay());
});
