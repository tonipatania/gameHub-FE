# GameHub — Frontend

Angular frontend for **GameHub**, a social network for video games, backed by the Spring Boot
API in [`../gameHub-backend`](../gameHub-backend) (MongoDB + Neo4j).

The project originated from a university assignment whose goal was to build a multi-database
application, using each database for what it does best; see the backend README for details.

## Stack

- Angular 22 (standalone components, SSR via `@angular/ssr`)
- TailwindCSS
- RxJS

## Features

- **Auth**: login and signup
- **Home**: review feed, recommended games, people to follow
- **Game catalog**: paginated browsing with search by name/genre
- **Game detail**: info, reviews, likes, writing reviews, wishlist toggle
- **Wishlist**: add/remove games to play
- **Community**: follow users, discover suggested friends (Neo4j-backed)
- **Profile / Settings**: public wishlist, username editing

## Prerequisites

1. The Spring Boot backend running on `http://localhost:8080` (see
   [`../gameHub-backend`](../gameHub-backend) for setup).
2. MongoDB and Neo4j running (empty is fine — see the backend README for optionally importing
   your own dump).

## Running

```bash
npm install
npm start
```

The app is available at `http://localhost:4200`. API calls go through the dev proxy
(`proxy.conf.json`), which forwards `/api/*` to `http://localhost:8080`.

## Test credentials

No dump is distributed with this project (see the backend README) — sign up a new account from
the app itself to get a user to test with.

## Production build

```bash
npm run build
```

## Structure

```
src/app/
├── core/           # models, API services, guards, interceptors, i18n
├── shared/         # reusable components
└── features/       # pages: auth, home, games, wishlist, friends, profile, settings
```
