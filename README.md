# Fashion Haven

Fashion Haven is a React shopping demo with Firebase authentication and Firestore-backed categories. It includes a shop catalog, category pages, cart, checkout page, email/password sign-in, and Google sign-in.

## Prerequisites

- Node.js and npm
- A Firebase project with Email/Password and Google authentication enabled
- Firestore enabled with a `categories` collection containing category documents

The Firebase configuration is currently set in `src/utils/firebase/firebase.utils.js`; no environment variables are required for the checked-in setup.

## Install and run

```bash
npm install
npm start
```

Open `http://localhost:3000`. The development server reloads after source changes.

## Firebase data

The app reads category documents from the Firestore `categories` collection. Each document is expected to provide the fields used by the shop UI, including `title` and `items`.

When a user signs in or registers, the app creates a matching document in the Firestore `users/{uid}` collection. Email/password and Google authentication both use the Firebase project configured in `src/utils/firebase/firebase.utils.js`.

For your own Firebase project, replace the `firebaseConfig` object in that file with its web app configuration. Then configure authentication providers and Firestore security rules appropriate for your project.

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

### `npm run eject`

Ejects the Create React App configuration. This is a permanent, one-way operation and is normally unnecessary.
