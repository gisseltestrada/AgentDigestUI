# AgentDigest

AgentDigest is a personal knowledge base with retrieval-augmented generation (RAG). You feed it sources — web articles or YouTube videos — and it ingests, chunks, and embeds their content. You can then ask questions in plain English and get answers grounded strictly in your own saved sources, with citations back to where each answer came from.

## How it works

1. **Add a source** — paste a URL (a web article or a YouTube link) or raw text.
2. **Ingestion** — the backend scrapes the page (or pulls the YouTube transcript), splits the text into overlapping chunks, and embeds each chunk with Google Gemini.
3. **Storage** — chunks and their embeddings are stored in PostgreSQL using the `pgvector` extension.
4. **Ask a question** — your question is embedded and compared against stored chunks via vector similarity search; the closest, relevant chunks are pulled in as context.
5. **Answer** — Gemini generates a reply using only that retrieved context, and the response is returned along with the source(s) it was drawn from. If nothing relevant is found, it says so instead of guessing.

## Repository Structure

```
AgentDigest/
├── AgentDigestAPI/        # NestJS backend — REST API + background worker
└── AgentDigestUI-react/   # React frontend
```

| Project | Stack | Purpose |
|---|---|---|
| [AgentDigestAPI](AgentDigestAPI/) | NestJS 11, TypeScript, Prisma | Source ingestion, chunking, embedding, vector search, chat/RAG endpoints |
| [AgentDigestUI-react](AgentDigestUI-react/) | React 19, TypeScript, Vite | Add/manage sources, chat-style Q&A UI with cited answers |

> Note: an earlier Angular frontend (`AgentDigestUI/`) has been superseded by the React app above and is no longer actively developed.

## Tech Stack

- **Backend:** Node.js, TypeScript, [NestJS](https://nestjs.com/) — separate API process and background worker process
- **Database:** PostgreSQL with the [`pgvector`](https://github.com/pgvector/pgvector) extension for vector similarity search, via [Prisma](https://www.prisma.io/)
- **AI/LLM:** Google Gemini (`@google/genai`) for text embeddings and chat completions
- **Content extraction:** [Cheerio](https://cheerio.js.org/) for HTML scraping, [yt-dlp](https://github.com/yt-dlp/yt-dlp) for YouTube transcript extraction
- **Frontend:** React 19, TypeScript, Vite, Sass modules, `marked` + `DOMPurify` for safely rendering markdown replies
- **Infra:** Docker Compose for local PostgreSQL/pgvector

## Getting Started

### Prerequisites

- Node.js `24.18.0` (see [`.nvmrc`](.nvmrc))
- Docker (for the local PostgreSQL/pgvector database)
- [`yt-dlp`](https://github.com/yt-dlp/yt-dlp) installed and on your `PATH` (used for YouTube transcript extraction)
- A [Google Gemini API key](https://ai.google.dev/)

### 1. Start the database

```bash
docker compose up -d
```

This starts a PostgreSQL instance with the `pgvector` extension enabled (see [`docker-compose.yml`](docker-compose.yml)).

### 2. Configure the backend

Create an `AgentDigestAPI/.env` file with:

```
DATABASE_URL=postgresql://agentdigest:agentdigest@localhost:5432/agentdigest
GEMINI_API_KEY=your-gemini-api-key
```

### 3. Run the backend (AgentDigestAPI)

```bash
cd AgentDigestAPI
npm install
npm run db:migrate       # apply Prisma migrations (creates tables + vector columns)
npm run start:dev        # API process -> http://localhost:3000
npm run start:worker:dev # background worker process
```

### 4. Run the frontend (AgentDigestUI-react)

```bash
cd AgentDigestUI-react
npm install
npm run dev              # -> http://localhost:5173
```

Open the frontend in your browser, add a source (a URL or pasted text), and once it's ingested, ask a question about it in the chat panel.

## API Overview

| Endpoint | Description |
|---|---|
| `GET /health` | Health check |
| `GET /sources` | List all saved sources |
| `GET /sources/:id` | Get a single source |
| `POST /sources` | Add a source (`{ title?, url?, content? }`) — scrapes/transcribes, then ingests (chunk + embed) |
| `PUT /sources/:id` | Update a source and re-ingest it |
| `DELETE /sources/:id` | Delete a source and its chunks |
| `POST /chat` | Ask a question (`{ message }`) — returns `{ reply, citations }` |

## Roadmap

- [ ] Auth (JWT / refresh tokens) and user/profile service
- [ ] File upload support (PDF, DOCX) in addition to URLs/text
- [ ] Chat history / conversation persistence
- [ ] File storage via MinIO/S3 for original/extracted files
- [ ] Redis for caching and job queueing
- [ ] Dockerize the API/UI; deployment pipeline (CI/CD, Kubernetes)
- [ ] Monitoring/alerting
