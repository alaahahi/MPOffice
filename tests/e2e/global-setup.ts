import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { E2E_DATABASE, E2E_ENV } from './env';

/** Starts every run from an empty database that is not the one you work in. */
export default function globalSetup() {
    writeFileSync(E2E_DATABASE, '');
    const env = { ...process.env, ...E2E_ENV };
    execSync('php artisan migrate --force', { env, stdio: 'inherit' });
    execSync('php artisan db:seed --class=E2eSeeder --force', { env, stdio: 'inherit' });
}
