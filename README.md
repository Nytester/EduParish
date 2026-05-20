# EduFuture AI

A Louisiana education decision-support platform built for hackathon.

## Project Structure

```
edufuture-ai/
├── data/
│   ├── raw/          # Original, unmodified source data (CSVs, JSONs, etc.)
│   └── processed/    # Cleaned and transformed data ready for analysis or API use
├── scripts/          # One-off data processing, ingestion, and utility scripts
├── backend/          # FastAPI server — REST API and business logic
├── frontend/         # React app — user interface
└── docs/             # Architecture notes, data dictionaries, design decisions
```

## Stack

- **Backend**: Python + FastAPI
- **Frontend**: React (Vite)
- **Data**: Python scripts for ETL

## Quickstart

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```
