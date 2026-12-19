import path from 'node:path';

// Set E2E_PORT if something else is already listening on the usual one.
export const E2E_PORT = process.env.E2E_PORT || '8765';
export const E2E_URL = `http://127.0.0.1:${E2E_PORT}`;
export const E2E_DATABASE = path.resolve('database/e2e.sqlite');
export const E2E_STORAGE = path.resolve('storage/e2e'); // made by prepare-storage.mjs
export const E2E_ENV = { DB_DATABASE: E2E_DATABASE, APP_URL: E2E_URL, LARAVEL_STORAGE_PATH: E2E_STORAGE };
