# Spikerz Backend API

A robust NestJS-based backend API featuring real-time rate limiting, analytics, and WebSocket support.

## 📋 Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Features](#features)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Redis Setup with Docker](#redis-setup-with-docker)
- [Running the Project](#running-the-project)
- [Testing](#testing)
- [API Documentation](#api-documentation)
- [Environment Variables](#environment-variables)
- [Project Structure](#project-structure)

## 🎯 Overview

Spikerz Backend is a high-performance API server built with NestJS that provides rate limiting functionality with real-time WebSocket updates. The application uses Redis for efficient rate limit tracking and supports administrative controls for user management and analytics.

## 🛠 Tech Stack

### Core Framework
- **[NestJS](https://nestjs.com/)** (v11.0.1) - Progressive Node.js framework for building efficient, scalable server-side applications
  - Built with TypeScript
  - Modular architecture
  - Dependency injection
  - Decorator-based programming

### Real-time Communication
- **[Socket.io](https://socket.io/)** (v4.8.1) - Enables real-time, bidirectional event-based communication
  - WebSocket Gateway for live rate limit updates
  - Client notifications for limit exceeded events
- **[@nestjs/websockets](https://www.npmjs.com/package/@nestjs/websockets)** & **[@nestjs/platform-socket.io](https://www.npmjs.com/package/@nestjs/platform-socket.io)** - NestJS integration for WebSockets

### Data Store
- **[Redis](https://redis.io/)** (v5.9.0) - In-memory data structure store used for:
  - Atomic rate limit counters
  - User suspension tracking
  - Request history logging
  - Fast key-value operations with TTL support

### API Documentation
- **[Swagger/OpenAPI](https://swagger.io/)** - Auto-generated interactive API documentation
  - **[@nestjs/swagger](https://www.npmjs.com/package/@nestjs/swagger)** (v11.2.1) - NestJS integration
  - **[swagger-ui-express](https://www.npmjs.com/package/swagger-ui-express)** (v5.0.1) - UI renderer
  - Available at `/docs` endpoint

### Validation & Configuration
- **[nestjs-zod](https://www.npmjs.com/package/nestjs-zod)** (v5.0.1) - Type-safe request validation using Zod schemas
- **[@nestjs/config](https://www.npmjs.com/package/@nestjs/config)** (v4.0.2) - Configuration management with environment variables

### Development Tools
- **TypeScript** (v5.7.3) - Type-safe JavaScript
- **Jest** (v30.0.0) - Testing framework with coverage support
- **ts-jest** (v29.2.5) - TypeScript preprocessor for Jest
- **ESLint** & **Prettier** - Code quality and formatting
- **cross-env** (v10.1.0) - Cross-platform environment variable setting

## ✨ Features

- **Rate Limiting System**
  - Per-user request counting with Redis
  - Configurable rate limits via environment variables
  - Automatic window reset with TTL
  - Request history tracking (last 1000 requests)

- **Real-time WebSocket Updates**
  - Live rate limit status broadcasts
  - Limit exceeded notifications
  - Client synchronization

- **Admin Controls**
  - Reset user rate limits
  - Adjust rate limit counters
  - Add extra quota
  - Suspend/unsuspend users
  - User analytics dashboard

- **Analytics**
  - Total users tracking
  - Near-limit user percentage
  - Top users by request count
  - Aggregated statistics

- **API Features**
  - CORS support
  - Global validation pipes
  - Interactive API documentation
  - RESTful endpoints
  - WebSocket gateway

## 🏗 Architecture

The application follows NestJS modular architecture:

```
┌─────────────────────────────────────────────────┐
│                  Client Apps                    │
│         (Frontend, Mobile, etc.)                │
└────────────┬────────────────────┬────────────────┘
             │                    │
    REST API │                    │ WebSocket
             │                    │
┌────────────▼────────────────────▼────────────────┐
│              NestJS Application                  │
│  ┌────────────────────────────────────────────┐ │
│  │         Global Interceptors                │ │
│  │      (Rate Limit Enforcement)              │ │
│  └────────────────────────────────────────────┘ │
│  ┌────────────┐  ┌──────────────────────────┐  │
│  │Controllers │  │    WebSocket Gateway     │  │
│  │  - Users   │  │   (Rate Limit Updates)   │  │
│  │  - Rate    │  │                          │  │
│  │  - Analytics│  │                          │  │
│  └──────┬─────┘  └──────────────────────────┘  │
│         │                                        │
│  ┌──────▼─────────────────────────────────────┐ │
│  │         Rate Limit Service                 │ │
│  │   (Business Logic & Redis Operations)      │ │
│  └──────┬─────────────────────────────────────┘ │
└─────────┼────────────────────────────────────────┘
          │
┌─────────▼─────────────────────────────────────┐
│              Redis Server                     │
│  - Rate counters: rate:<userId>               │
│  - Suspensions: rate:suspend:<userId>         │
│  - History: rate:history:<userId>             │
│  - Last request: rate:lastRequest:<userId>    │
└───────────────────────────────────────────────┘
```

### Key Components:

- **Interceptors**: Global rate limit enforcement on all incoming requests
- **Controllers**: Handle HTTP endpoints for users, admin, analytics, and testing
- **Services**: Business logic and Redis operations
- **Gateways**: WebSocket server for real-time updates
- **DTOs**: Data transfer objects with Zod validation
- **Guards/Pipes**: Request validation and transformation

## 📦 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** >= 18.x
- **npm** >= 9.x (or **yarn** >= 1.22.x)
- **Redis** >= 6.x (or Docker to run Redis in a container)
- **Git** (for cloning the repository)

## 🚀 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd spikerz-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   Create a `.env.development` file in the root directory:
   ```env
   # Server Configuration
   NODE_ENV=development
   PORT=3000
   
   # CORS Configuration (comma-separated origins)
   CORS_ORIGIN=http://localhost:3001,http://localhost:3000
   
   # Redis Configuration
   REDIS_URL=redis://localhost:6379
   
   # Rate Limiting Configuration
   RATE_LIMIT=10
   ```

   For production, create a `.env.production` file:
   ```env
   NODE_ENV=production
   PORT=3000
   CORS_ORIGIN=https://your-production-domain.com
   REDIS_URL=redis://your-redis-host:6379
   RATE_LIMIT=100
   ```

## 🐳 Redis Setup with Docker

### Option 1: Run Redis with Docker (Recommended)

1. **Pull the Redis image**
   ```bash
   docker pull redis:latest
   ```

2. **Run Redis container**
   ```bash
   docker run -d \
     --name spikerz-redis \
     -p 6379:6379 \
     redis:latest
   ```

3. **Verify Redis is running**
   ```bash
   docker ps | grep spikerz-redis
   ```

4. **Connect to Redis CLI (optional)**
   ```bash
   docker exec -it spikerz-redis redis-cli
   ```

## 🏃 Running the Project

### Development Mode

Start the server with hot-reload:
```bash
npm run start:dev
```

The server will start on `http://localhost:3000` (or the port specified in `.env`)

### Debug Mode

Run with Node.js debugger attached:
```bash
npm run start:debug
```

Attach your debugger to port `9229`

### Production Mode

1. **Build the project**
   ```bash
   npm run build
   ```

2. **Start the production server**
   ```bash
   npm run start:prod
   ```

### Other Commands

```bash
# Start without watch mode
npm start

# Format code with Prettier
npm run format

# Lint and fix code
npm run lint
```

## 🧪 Testing

The project uses **Jest** as the testing framework with TypeScript support via `ts-jest`.

### Test Configuration

Jest is configured in `jest.config.ts` with the following settings:
- Test files: `*.spec.ts`
- Root directory: project root
- Coverage directory: `./coverage`
- Preset: `ts-jest`
- Environment: `node`

### Running Tests

#### Run all tests
```bash
npm test
```

#### Run tests in watch mode
Automatically re-run tests when files change:
```bash
npm run test:watch
```

#### Run tests with coverage report
Generates a detailed coverage report in the `./coverage` directory:
```bash
npm run test:cov
```

#### Debug tests
Run tests with Node.js debugger:
```bash
npm run test:debug
```

Then attach your debugger to the Node process.

### Test Structure

Test files are located alongside the source files with the `.spec.ts` extension:

```
src/
├── interceptors/
│   ├── rate-limit.interceptor.ts
│   └── rate-limit.interceptor.spec.ts
├── services/
│   ├── rate-limit.service.ts
│   └── rate-limit.service.spec.ts (if created)
└── ...
```

## 📚 API Documentation

### Swagger UI

Once the server is running, access the interactive API documentation at:

```
http://localhost:3000/docs
```

The Swagger UI provides:
- Complete API endpoint reference
- Request/response schemas
- Interactive "Try it out" feature
- Authentication testing
- Model definitions

### Main Endpoints

#### Users
- `GET /users` - List all users (for testing)
- `GET /users/:id` - Get user details
- `POST /users` - Create a new user

#### Rate Limiting (Admin)
- `GET /rate-limit/:userId/status` - Get current rate limit status
- `POST /rate-limit/:userId/reset` - Reset user's rate limit
- `POST /rate-limit/:userId/adjust` - Set counter to specific value
- `POST /rate-limit/:userId/extra` - Add extra quota
- `POST /rate-limit/:userId/suspend` - Suspend user
- `POST /rate-limit/:userId/unsuspend` - Unsuspend user
- `GET /rate-limit/:userId/history` - Get request history

#### Analytics
- `GET /analytics` - Get aggregated analytics
- `GET /analytics/users` - Get detailed user analytics

#### Test Endpoint
- `GET /test` - Simple endpoint for rate limit testing

### WebSocket Events

#### Server to Client Events

**`rate:update`**
Emitted when a user's rate limit is updated:
```typescript
{
  userId: string;
  count: number;
  limit: number;
  remaining: number;
  resetAt: string; // ISO timestamp
  lastRequest: string; // ISO timestamp
}
```

**`rate:limit_exceeded`**
Emitted when a user exceeds their rate limit:
```typescript
{
  userId: string;
}
```

## 🔧 Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `NODE_ENV` | Environment mode | `development` | No |
| `PORT` | Server port | `3000` | No |
| `CORS_ORIGIN` | Allowed CORS origins (comma-separated) | `http://localhost:3001` | No |
| `REDIS_URL` | Redis connection URL | `redis://localhost:6379` | No |
| `RATE_LIMIT` | Requests allowed per hour | `100` | No |

### Environment-specific Files

The application loads environment variables in the following order:
1. `.env.<NODE_ENV>` (e.g., `.env.production`, `.env.development`)
2. `.env` (fallback)

## 📁 Project Structure

```
spikerz-backend/
├── src/
│   ├── controllers/          # HTTP route handlers
│   │   ├── analytics.controller.ts
│   │   ├── rate-limit.controller.ts
│   │   ├── test.controller.ts
│   │   └── users.controller.ts
│   ├── dtos/                 # Data Transfer Objects with validation
│   │   ├── analytics.dto.ts
│   │   ├── rate-limit.dto.ts
│   │   └── users.dto.ts
│   ├── gateways/             # WebSocket gateways
│   │   └── rate-limit.gateway.ts
│   ├── interceptors/         # Request/response interceptors
│   │   ├── rate-limit.interceptor.ts
│   │   └── rate-limit.interceptor.spec.ts
│   ├── services/             # Business logic services
│   │   └── rate-limit.service.ts
│   ├── lib/                  # Utility functions and configuration
│   │   ├── config.ts
│   │   └── utils.ts
│   ├── types.ts              # TypeScript type definitions
│   ├── app.module.ts         # Root application module
│   └── main.ts               # Application entry point
├── dist/                     # Compiled JavaScript output
├── coverage/                 # Test coverage reports
├── node_modules/             # Dependencies
├── .env                      # Environment variables (local)
├── .env.production           # Production environment variables
├── jest.config.ts            # Jest test configuration
├── nest-cli.json             # NestJS CLI configuration
├── package.json              # Project metadata and dependencies
├── tsconfig.json             # TypeScript compiler configuration
├── tsconfig.build.json       # TypeScript build configuration
├── eslint.config.mjs         # ESLint configuration
└── README.md                 # This file
```

### Key Files

- **`main.ts`**: Bootstrap application, configure CORS, Swagger, and global pipes
- **`app.module.ts`**: Register all controllers, providers, and modules
- **`rate-limit.service.ts`**: Core Redis operations for rate limiting
- **`rate-limit.interceptor.ts`**: Global request interceptor for rate limit enforcement
- **`rate-limit.gateway.ts`**: WebSocket server for real-time updates
- **`types.ts`**: Shared TypeScript interfaces and types
