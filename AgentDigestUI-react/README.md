# AgentDigest UI (React)

The frontend for [AgentDigest](../README.md) — a personal knowledge system that ingests content (articles, YouTube videos, pasted text) and lets you ask questions over your own library with cited answers.

This is a React port of the original [Angular UI](../AgentDigestUI/), kept side by side with it for now during the migration. It talks to the [NestJS API](../AgentDigestAPI/) at `http://localhost:3000`.

## Features

- **Sources panel** — add a source from a webpage/YouTube URL (auto-extracted) or pasted text, see your saved sources, delete any of them.
- **Ask panel** — ask a question in plain language and get a markdown-rendered, cited answer grounded in your saved sources.

## Stack

- [React 19](https://react.dev/) + TypeScript, built with [Vite](https://vite.dev/)
- SCSS Modules for styling (light/dark theme via `prefers-color-scheme`)
- [marked](https://github.com/markedjs/marked) to render the chat reply's markdown, sanitized with [DOMPurify](https://github.com/cure53/DOMPurify) before it's injected into the DOM

## Getting Started

### Prerequisites
- Node.js `24.18.0` (see [`.nvmrc`](../.nvmrc))
- The backend running at `http://localhost:3000` — see [AgentDigestAPI](../AgentDigestAPI/)

### Run it

```bash
npm install
npm run dev      # http://localhost:5173
```

### Other scripts

```bash
npm run build     # type-check + production build to dist/
npm run preview   # preview the production build locally
npm run lint       # oxlint
```
