# Vybe Cabs Backend Assignment

## Overview
This project implements a simplified real-time driver allocation backend for a ride-hailing workflow. It supports:
- ride creation and lifecycle state transitions
- nearby driver discovery
- concurrent acceptance handling with a Redis lock plus idempotent persistence
- an automated concurrency verification test

## Architecture
```text
Rider Request -> Ride Service -> Redis lock -> Driver Notification -> Driver Accept -> Assignment
```

## Run with Docker
```bash
docker compose up -d
npm install
npm run start:dev
```

## Key endpoints
```bash
curl -X POST http://localhost:3000/rides \
  -H 'Content-Type: application/json' \
  -d '{"riderId":"rider-1","latitude":12.9,"longitude":77.5}'

curl 'http://localhost:3000/rides/nearby?latitude=12.9&longitude=77.5'

curl -X POST http://localhost:3000/rides/ride-1/accept \
  -H 'Content-Type: application/json' \
  -d '{"driverId":"driver-1"}'
```

## Tests
```bash
npm test -- ride-allocation.service.spec.ts
```
