<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Overview

This project implements a simplified real-time driver allocation backend for a ride-hailing workflow. It supports:
- ride creation and lifecycle state transitions
- nearby driver discovery
- concurrent acceptance handling with a Redis lock plus idempotent persistence
- an automated concurrency verification test

## Architecture

```text
Ride Request
   ↓
Ride Service
   ↓
Geo Search (Redis/Postgres)
   ↓
Driver Notification
   ↓
Driver Acceptance
   ↓
Assignment
```

```text
+----------------+      +-------------------+      +--------------------+
| Rider Request  | ---> | Geo Search        | ---> | Driver Notification |
+----------------+      +-------------------+      +--------------------+
        │                        │                           │
        │                        │                           │
        ▼                        ▼                           ▼
   Driver Accepts                                  Assignment Recorded
```

## Project setup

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

## Seeded data and manual testing

Run the seed script once after the database is up:

```bash
npx ts-node src/scripts/seed-drivers.ts
```

A ready-to-import Postman collection is available at [postman-collection.json](postman-collection.json).

## Run tests

```bash
npm test -- --runInBand src/rides/ride-allocation.service.spec.ts
```
