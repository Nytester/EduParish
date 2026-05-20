# Architecture

## Overview

EduFuture AI is a decision-support platform for Louisiana education stakeholders.

## Components

- **Frontend (React)**: User interface for exploring education data and AI recommendations
- **Backend (FastAPI)**: REST API serving data and AI-generated insights
- **Data pipeline**: Python scripts that ingest and clean raw education datasets

## Data Flow

```
Raw Data Sources → scripts/ → data/processed/ → backend API → frontend UI
```
