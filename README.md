# RAG Financial Assistant — UI

React frontend for the RAG Financial Assistant. This application provides the chat and document management experience for querying SEC filings, annual reports, and uploaded PDFs through a backend retrieval-augmented generation pipeline.

GitHub repository: [EltonGino/rag-financial-assistant-ui](https://github.com/EltonGino/rag-financial-assistant-ui)

## Overview

The UI is designed for a financial-document assistant backend that indexes reports, retrieves relevant passages, and returns grounded answers with citations. From the frontend, users can:

- browse indexed documents
- ingest documents from an available library
- upload their own PDF reports
- filter queries by company and year
- ask questions in quick-answer or deep-analysis mode
- read markdown answers with page-level citations

## Features

- Chat interface with inline source citations
- Document library with on-demand indexing
- Real-time progress feedback during streamed document ingestion
- Quick answer and deep analysis modes
- Dark and light mode
- Drag-and-drop PDF upload
- Filtering by company and year
- Markdown answer rendering
- Persistent UI theme preference via local storage

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | React 19 |
| Build tool | Vite |
| Styling | Tailwind CSS v3 |
| HTTP client | Axios |
| Markdown rendering | `react-markdown` |
| Entry point | Vite + React DOM |
| Fonts | Inter via Google Fonts |

## Prerequisites

- Node.js 18 or newer
- npm 9 or newer recommended
- RAG Financial Assistant backend API running locally or remotely

For local development, the UI expects the backend at `http://localhost:8000` when the frontend is opened from `localhost`.

## Setup

```bash
# Install dependencies
npm install

# Start the development server
npm start
```

The Vite dev server runs on [http://localhost:3000](http://localhost:3000).

## Environment Variables

Create an `.env` file in the project root to override the backend API URL:

```bash
VITE_API_BASE_URL=https://your-api.example.com
```

Supported variables:

- `VITE_API_BASE_URL`: primary Vite environment variable
- `REACT_APP_API_BASE_URL`: legacy fallback supported for older setups

Resolution behavior:

1. Use `VITE_API_BASE_URL` if present
2. Otherwise use `REACT_APP_API_BASE_URL` if present
3. Otherwise use `http://localhost:8000` when running on `localhost`
4. Otherwise fall back to the current site origin

## Available Scripts

```bash
npm start
npm run dev
npm run build
npm run preview
npm test
```

- `npm start`: starts the Vite development server
- `npm run dev`: same as `npm start`
- `npm run build`: builds the production bundle into `dist/`
- `npm run preview`: serves the production build locally
- `npm test`: placeholder command for now; automated tests are not configured yet

## Project Structure

```text
.
├── index.html
├── public/
│   ├── favicon.ico
│   ├── logo192.png
│   ├── logo512.png
│   ├── manifest.json
│   └── robots.txt
├── src/
│   ├── components/
│   │   ├── ChatArea.jsx
│   │   ├── DocumentItem.jsx
│   │   ├── InputBar.jsx
│   │   ├── Message.jsx
│   │   └── Sidebar.jsx
│   ├── lib/
│   │   └── api.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── postcss.config.js
├── tailwind.config.js
└── vite.config.js
```

## Component Guide

- `App.jsx`: root shell, shared app state, theme persistence, layout composition
- `Sidebar.jsx`: indexed document list, upload UI, indexing progress, theme toggle, document filters
- `DocumentItem.jsx`: selectable indexed-document row with delete action
- `ChatArea.jsx`: scrollable conversation history and loading state
- `Message.jsx`: question/answer rendering with markdown and citation chips
- `InputBar.jsx`: prompt input, send action, and answer-mode toggle
- `src/lib/api.js`: API base URL resolution, Axios client setup, request error helpers

## Usage

### Index a document from the library

1. Open the left sidebar
2. Expand the available document section
3. Click `+ Add` for the document you want
4. Wait for the progress bar to complete
5. The document will appear in the indexed list

### Upload your own PDF

1. Enter a company name
2. Enter a 4-digit year
3. Drag a PDF into the upload zone, or click to browse
4. Wait for the upload and indexing flow to finish
5. Query it from the indexed list

### Query documents

1. Select a specific document to scope the query, or leave `All documents` selected
2. Type a question in the input bar
3. Choose between:
   `Quick answer` for faster focused responses
   `Deep analysis` for broader map-reduce style coverage
4. Submit the prompt and review the answer with citations

## Backend Contract

This frontend expects a backend with endpoints similar to:

- `GET /documents`
- `GET /available-documents`
- `POST /query`
- `POST /ingest/upload`
- `POST /ingest/url/stream`
- `DELETE /documents`

Expected backend responsibilities:

- maintain the indexed document library
- ingest uploaded PDFs
- stream ingestion progress events
- answer questions with source metadata
- support optional filtering by company and year

## Build and Preview

```bash
# Production build
npm run build

# Preview the production build locally
npm run preview
```

Build output is generated in `dist/`.

## Deployment Notes

- If frontend and backend live on different origins, enable CORS on the backend
- If deploying behind HTTPS, point `VITE_API_BASE_URL` to the secure backend URL
- Static assets are served from `public/`
- Vite environment variables must be prefixed with `VITE_` to be exposed to the client

## Security Notes

- The frontend validates uploads as PDFs before sending them
- Assistant markdown links are sanitized before rendering
- API requests use a shared client with timeout handling
- Theme preference is the only value persisted in local storage

## Current Limitations

- No automated frontend test suite yet
- This repository contains the UI only; retrieval, embeddings, reranking, and generation are handled by the backend
- Multi-document selection is currently filter-based by company/year rather than a full multi-select workspace
