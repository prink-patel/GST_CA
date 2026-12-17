# gst-desktop-app

An Electron application with React

## Recommended IDE Setup

- [VSCode](https://code.visualstudio.com/) + [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint) + [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)

## Project Setup

### Install

```bash
$ npm install
```

### Development

```bash
$ npm run dev
```

### Database (First-Time Setup)

After setting `DATABASE_URL` in your `.env`, initialize the schema for the first time by running:

```bash
$ npx prisma migrate dev --name init
```

This creates and applies the initial migration and generates the Prisma client.

### Build

```bash
# For windows
$ npm run build:win

# For macOS
$ npm run build:mac

# For Linux
$ npm run build:linux
```

## Database URL In Installed App (Windows)

In development, `npm run dev` can pick up `DATABASE_URL` from the project `.env`.
In an installed Windows build, the app does not run from your project folder, so `.env` is loaded from the user data folder.

On first launch, if `%APPDATA%/gst-desktop-app/.env` is missing, the app opens a setup dialog where the user can enter/edit the PostgreSQL URL.
The input is pre-filled from `env.template` (if present), and the saved value is written to:

`%APPDATA%/gst-desktop-app/.env`

Subsequent launches do not show the dialog as long as this file exists.

You can also edit this file manually if needed:

```env
DATABASE_URL="postgresql://user:password@host:5432/dbname?schema=public"
```

Restart the app after editing this file.
