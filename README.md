# Agent Testing Tool

A lightweight web app for **systematically testing and scoring LLM/agent
question-answering quality**. Define a test set once, run it against an agent,
and turn fuzzy "does it answer well?" judgments into observable, comparable
signals — across runs and across agents.

> Built to answer a practical product question: *is this agent actually getting
> better at helping users, version over version?* — not just "does it respond".

## Why

When you iterate on an agent (prompts, knowledge base, model), it's easy to
"feel" that it improved and hard to *show* it. This tool makes evaluation
repeatable:

- a fixed bank of questions with reference answers and per-question criteria,
- batch execution against any configured agent,
- automatic rubric scoring **plus** human scoring, so each answer gets a
  number you can track and compare.

## Features

- **Projects → Agents → Questions** hierarchy, with a shared prompt per project.
- **Agent management**: configure multiple agents (MAXKB two-step API, with room
  for OpenAI / Coze style backends); built-in connection test.
- **Batch question management** with table-style editing.
- **Async test runs**: run a whole question set, cancel mid-run, track progress.
- **Scoring**:
  - *Auto rubric* — weighted mix of keyword match (30%), length fit (20%),
    required content (25%), forbidden content (25%), with a text-similarity
    fallback (`server/src/utils/scoring.ts`).
  - *Manual* — star rating + notes + screenshot upload for qualitative review.
- **History & comparison** of past runs and results.

## Tech stack

- **Frontend**: React + Vite + TypeScript + Tailwind CSS + Zustand
- **Backend**: Node.js + Express + SQLite
- **Data model**: `Projects → Agents → Questions`, `TestRuns → Results`
  (cascade delete from agent down to its questions)

## Project structure

```
client/   React frontend (pages, components, store, api client)
server/   Express backend
  src/
    routes/    projects / agents / questions / testRuns / uploads / backup
    db/        SQLite schema + migrations
    utils/     agentCaller (the agent call loop), scoring, backup
tests/    API smoke tests
```

## Quickstart

```bash
# backend (port 3001)
cd server
cp .env.example .env
npm install
npm run dev

# frontend (port 3000) — in another terminal
cd client
cp .env.example .env
npm install
npm run dev
```

Open http://localhost:3000, create a project, add an agent (fill in its base
URL / app id / authorization token in the UI), add some questions, and run a test.

## Configuration

Agent credentials (base URL, app id, authorization token) are **entered in the
UI and stored per-agent in the local SQLite database** — none are hardcoded.
You can optionally prefill defaults via the client env:

```
# client/.env
VITE_API_URL=http://localhost:3001/api
VITE_DEFAULT_BASE_URL=     # optional, prefills the agent form
VITE_DEFAULT_APP_ID=       # optional
```

## Notes

This is a personal/portfolio project. The database, logs, uploads and any real
credentials are intentionally excluded from the repository.

## License

MIT
