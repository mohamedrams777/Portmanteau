# Portmanteau — "where Brand meet Creators"

A professional social networking and brand collaboration platform built on the **MEAN stack** (**MongoDB**, **Express.js**, **Angular**, **Node.js**) with **Socket.IO**, **Tailwind CSS**, **Angular Material**, and **OpenAPI/Swagger**.

## Core Capabilities

- **Role-Based Ecosystem**: Dedicated registration, authentication, JWT + RBAC protection, and tailored dashboards for **Organizations**, **Influencers**, **Freelancers**, and **Administrators**.
- **Professional Social Feed**: Instagram + LinkedIn inspired feed supporting text, image, video, product promotion, campaign announcement, and portfolio showcase posts, filtered by `Organizations`, `Influencers`, `Freelancers`, `Campaigns & Opportunities`, and `Following`.
- **Brand Ambassador & Collaborator System**: Complete application and recruitment lifecycle (`Pending` -> `Under Review` -> `Shortlisted` -> `Accepted` / `Collaboration Active` -> `Completed`) with automatic private collaboration room provisioning.
- **Multi-Factor Recommendation Engine**: Matches creators and campaigns using niche/category fit, skills, platform compatibility, engagement quality, experience, and budget alignment (never ranked solely on follower counts).
- **Social Media Integrations**: Supports YouTube, Instagram, and Reddit links with official API sync when credentials are configured in `.env`. Never fabricates analytics; development sample data is explicitly tagged `Demo Sample`.
- **Real-Time Messaging & Notifications**: Socket.IO powered private 1-on-1 and collaboration chat rooms with media/document attachments, typing indicators, read receipts, and real-time notifications.
- **Admin Console**: User suspension, organization verification, post moderation, report handling, and category management.

## Quick Start (Local Development)

### 1. Backend
```bash
cd backend
npm install
npm run dev
```
- API runs at `http://localhost:5000/api`
- Swagger UI at `http://localhost:5000/api-docs`
- Automated integration tests: `npm test`

### 2. Frontend
```bash
cd frontend
npm install
npm start
```
- Angular app runs at `http://localhost:4200` (proxied to `:5000`)

### 3. Docker Compose
```bash
docker compose up --build
```

## Development Demo Accounts (Password: `Password123!`)
- **Organization**: `brand@luminaaudio.dev`
- **Influencer**: `maya@creatorstudio.dev`
- **Freelancer**: `alex@motioncraft.dev`
- **Admin**: `admin@adbridge.dev`

