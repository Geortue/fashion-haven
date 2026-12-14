# Fashion Haven

Fashion Haven is a React shopping demo with Firebase authentication and Firestore-backed categories. It includes a shop catalog, category pages, cart, checkout page, email/password sign-in, and Google sign-in.

## Prerequisites

- Node.js and npm
- A Firebase project with Email/Password and Google authentication enabled
- Firestore enabled with a `categories` collection containing category documents
- Java 11 or later, only for `npm run test:rules` (the Firestore emulator)

The Firebase configuration is read from `REACT_APP_FIREBASE_*` environment variables. Copy `.env.example` to `.env.local` and fill in your web app's values; on Netlify, set the same variables in the site's environment settings. `npm run build` stops with an error if any are missing. See [docs/firebase-setup.md](docs/firebase-setup.md) for the full setup.

## Install and run

```bash
npm install
cp .env.example .env.local   # then fill in your Firebase values
npm start
```

Open `http://localhost:3000`. The development server reloads after source changes.

## Firebase data

The app reads category documents from the Firestore `categories` collection. Each document is expected to provide the fields used by the shop UI, including `title` and `items`.

When a user signs in or registers, the app creates a matching document in the Firestore `users/{uid}` collection. Email/password and Google authentication both use the Firebase project named by the environment variables.

Security rules are in `firestore.rules`: anyone can read the catalog, only admins can change it, and each user can read and update only their own profile. Load your catalog from a JSON file with `npm run seed:catalog` (see `data/catalog.example.json` for the format). [docs/firebase-setup.md](docs/firebase-setup.md) covers creating the project, deploying the rules, loading the catalog and adding admins.

## Routes

- `/` - home and category directory
- `/shop` - category previews
- `/shop/:category` - products in a category
- `/auth` - sign-in and registration
- `/checkout` - cart checkout view

## Available scripts

In the project directory:

### `npm start`

Runs the app in development mode at `http://localhost:3000`.

### `npm test`

Starts the Create React App test runner in watch mode. To run the suite once, use:

```bash
npm test -- --watchAll=false
```

### `npm run build`

Creates an optimized production build in `build/`. The app is configured with `public/_redirects` so SPA route requests are forwarded to `index.html` when hosted by a redirect-aware static host.

### `npm run test:rules`

Starts the Firestore emulator and tests `firestore.rules` and the catalog checks. Run it after changing the rules. Needs Java.

### `npm run deploy:rules`

Deploys `firestore.rules` to the project in `.firebaserc` (copy `.firebaserc.example`).

### `npm run seed:catalog -- <file>`

Checks a catalog JSON file and loads it into the `categories` collection. Add `--dry-run` to only check it, or `--prune` to also delete categories missing from the file. Needs a service-account key; see the setup guide.

### `npm run set-admin -- <email>`

Gives a user the admin role that the rules require for catalog changes (`--remove` takes it away).

### `npm run eject`

Ejects the Create React App configuration. This is a permanent, one-way operation and is normally unnecessary.
