# Firebase setup

The app no longer has a Firebase project built in. It reads its settings from
environment variables, so you can point it at your own project. Follow these
steps once, in order.

## 1. Create the Firebase project

1. In the [Firebase console](https://console.firebase.google.com/), create a project
   (for example `fashion-haven`).
2. **Build > Authentication > Sign-in method**: enable **Email/Password** and **Google**.
3. **Authentication > Settings > Authorized domains**: add your live domain
   (for example `fashionhaven.netlify.app` and any custom domain). Google sign-in
   is refused on domains that aren't listed.
4. **Build > Firestore Database**: create a database in production mode. Pick a
   location close to your customers (for Australia, `australia-southeast1`). You
   can't change the location later.
5. **Build > Storage**: turn it on if you want to host product photos there.
6. **Project settings > General > Your apps**: add a **Web app** and copy its config values.

## 2. Configure the app

Copy `.env.example` to `.env.local` and fill in the values from step 1.6.
`.env.local` is ignored by git.

```bash
cp .env.example .env.local
```

On Netlify, add the same six `REACT_APP_FIREBASE_*` variables under **Site
configuration > Environment variables**. Do this **before** deploying this
change: the build stops with an error when they are missing, and Netlify keeps
serving the previous deploy until it succeeds.

These values are visible to anyone who loads the site. That's normal for
Firebase; the security rules are what protect the data.

## 3. Deploy the security rules

The rules live in `firestore.rules`:

- anyone can read the catalog (`categories`), only admins can change it;
- each signed-in user can read and update only their own `users/{uid}` profile,
  with only the fields the app uses, and can't delete it;
- everything else is closed.

```bash
cp .firebaserc.example .firebaserc     # then put your project id in it
npx firebase login
npm run deploy:rules
```

To test the rules locally against the Firestore emulator (needs Java 11+):

```bash
npm run test:rules
```

Run this after any change to `firestore.rules`.

## 4. Load your catalog

1. Upload your product photos (for example to Firebase Storage) and copy each
   photo's public `https://` address.
2. Copy `data/catalog.example.json` to `data/catalog.json` and fill in your
   categories and products. Each product needs an `id` that is unique across the
   whole catalog, a `name`, a `price` in AUD, and an `imageUrl`. Each category
   title becomes its page address (`Hats` → `/shop/hats`).
3. In **Project settings > Service accounts**, click **Generate new private key**
   and save the file as `service-account.json` in the project folder. Git ignores
   files with `service-account` in their name. Never commit or share this file:
   it gives full access to your project.
4. Check the file, then load it:

```bash
GOOGLE_APPLICATION_CREDENTIALS=./service-account.json npm run seed:catalog -- data/catalog.json --dry-run
```

```bash
GOOGLE_APPLICATION_CREDENTIALS=./service-account.json npm run seed:catalog -- data/catalog.json
```

Run the same command whenever the catalog changes. Add `--prune` to also delete
categories that you removed from the file.

The category tiles on the home page are still set in
`src/components/directory/directory.component.jsx`; update their titles and
pictures to match your categories.

## 5. Optional: admin accounts

The rules let users with the `admin` role change the catalog from the app
(useful if you later build an admin screen). To give someone that role:

```bash
GOOGLE_APPLICATION_CREDENTIALS=./service-account.json npm run set-admin -- someone@example.com
```

They need to sign out and back in. Add `--remove` to take the role away.
