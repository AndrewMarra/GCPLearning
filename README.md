# GCP Learning — E-commerce Orders & Analytics

A small but realistic **serverless microservices** app, built to learn
**Node.js + TypeScript, Google Cloud Platform, Firestore (NoSQL), and BigQuery**.

The theme is a mini e-commerce backend: take orders, store them, and analyze them.
It is deliberately over-commented — every file explains *what* it does and *why*.

---

## The big idea: two databases for two different jobs

The most important concept in this project is that **Firestore and BigQuery are not
competitors — they do opposite jobs**, and real systems use both together:

| | Firestore (NoSQL) | BigQuery (Warehouse) |
|---|---|---|
| Purpose | **Operational** — the live app's reads/writes | **Analytical** — reporting over lots of rows |
| Style | OLTP (many tiny, fast operations) | OLAP (few big scans/aggregations) |
| Question it answers | "Get order #123 right now" | "What was revenue per day last quarter?" |
| Rough SQL analogy | Like MySQL for the app | Like a giant read-only reporting replica |

We connect them with an **event-driven function**: when an order is written to
Firestore, a serverless function automatically streams a copy into BigQuery.

```
        Client (curl now, React in Phase 5)
                     │  REST / HTTPS
        ┌────────────┴────────────┐
        ▼                         ▼
  Orders API                 Analytics API
 (Cloud Function)           (Cloud Function)
   write / read               read aggregates
        │ writes                   │ SQL query
        ▼                          ▼
   Firestore  ── trigger ──▶   BigQuery
 (NoSQL / OLTP)  ETL function  (warehouse / OLAP)
```

---

## Tech stack

- **Language:** TypeScript on **Node.js**
- **API style:** REST, built with the Google **Functions Framework** (same code runs
  locally as a server *and* deploys as a Cloud Function)
- **Operational DB:** **Firestore** (Google's serverless NoSQL document database)
- **Analytics DB:** **BigQuery** (Google's serverless data warehouse)
- **Serverless:** **Cloud Functions (2nd gen)** for deployment
- **Repo:** npm **workspaces** monorepo

## Repository layout (grows phase by phase)

```
packages/shared/            Shared domain types (Product, Order)
services/orders-api/        Microservice: REST API -> Firestore
services/analytics-api/     Microservice: REST API -> BigQuery       (Phase 4)
services/etl-firestore-to-bq/  Microservice: Firestore -> BigQuery   (Phase 3)
```

---

## Roadmap

- [ ] **Phase 0 — Setup:** install gcloud CLI, create GCP project, enable billing + APIs
- [ ] **Phase 1 — Orders API + Firestore, 100% local** on the free emulator (no cloud cost)
- [ ] **Phase 2 — Deploy** the Orders API as a real serverless Cloud Function
- [ ] **Phase 3 — Event-driven ETL:** Firestore trigger streams orders into BigQuery
- [ ] **Phase 4 — Analytics API:** real SQL aggregations over BigQuery
- [ ] **Phase 5 — (Optional)** React frontend, a Domain-Driven-Design refactor, tests

## Cost

Everything here fits inside GCP's **free tier** (Firestore free quota, 2M free
function invocations/month, 1 TB free BigQuery queries/month). Phase 1 runs on a
local emulator and touches no cloud resources at all.

## Getting started

Instructions are added as each phase is built. See `docs/` (created in Phase 0) for
the step-by-step GCP setup walkthrough.
