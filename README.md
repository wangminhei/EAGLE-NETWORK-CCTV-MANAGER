# EAGLE NETWORK & CCTV MANAGER

Local web application for network and CCTV management on Windows.

## Requirements
- Node.js (v18+)
- npm

## Setup & Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Setup database:
   ```bash
   cd database
   npx prisma db push
   cd ..
   ```

3. Copy `.env.example` to `.env` in the root (if needed) or let the database package use the default.

## Running the Application

In the root directory, run:

```bash
npm run dev
```

This will concurrently start the backend API server and the frontend Vite server.

- Frontend URL: http://localhost:5173
- Backend Health API: http://localhost:3000/api/health
