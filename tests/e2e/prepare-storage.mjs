// An empty storage folder for the test server, so uploads and logs never mix with the real ones.
// It has to exist before the server boots, which is earlier than Playwright's global setup.
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve('storage/e2e');

rmSync(root, { recursive: true, force: true });
for (const folder of ['app/private', 'app/public', 'framework/views', 'framework/sessions', 'framework/cache/data', 'logs']) {
    mkdirSync(path.join(root, folder), { recursive: true });
}
