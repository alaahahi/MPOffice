import { expect, Page, test } from '@playwright/test';
import { loginAsAdmin, loginAsUser } from './helpers';

const ADMIN_PAGES = [
    '/admin', '/admin/documents', '/admin/users', '/admin/users/create', '/admin/users/1/edit', '/admin/templates',
    '/admin/logs', '/admin/settings', '/admin/system', '/documents', '/documents/create',
    '/settings/profile', '/settings/password', '/settings/appearance',
];
const USER_PAGES = ['/documents', '/documents/create', '/settings/profile', '/settings/password', '/settings/appearance'];

/** Loads each page and fails on script errors, failed requests or a page wider than the screen. */
async function visitAll(page: Page, paths: string[], shot: string) {
    const problems: string[] = [];
    let current = '';
    page.on('pageerror', (error) => problems.push(`${current}: ${error.message}`));
    page.on('console', (message) => message.type() === 'error' && problems.push(`${current}: ${message.text()}`));
    page.on('response', (response) => response.status() >= 400 && problems.push(`${current}: ${response.status()} ${response.url()}`));

    for (current of paths) {
        await page.goto(current);
        await page.waitForLoadState('networkidle');
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (overflow > 1) problems.push(`${current}: ${overflow}px wider than the screen`);
        if (process.env.SHOTS) {
            await page.screenshot({ path: `${process.env.SHOTS}/${shot}${current.replaceAll('/', '-')}.png`, fullPage: true });
        }
    }

    expect(problems).toEqual([]);
}

/** A document of every kind of screen: list row, show, edit and print. */
async function makeDocument(page: Page) {
    await page.goto('/documents/create');
    await page.getByRole('button', { name: /كتاب رسمي/ }).click();
    await page.getByLabel('عنوان المستند').fill('كتاب لفحص الصفحات');
    await page.getByLabel('نص الرسالة').fill('نص تجريبي.');
    await page.getByRole('button', { name: 'إرسال', exact: true }).click();
    await page.waitForURL(/\/documents\/\d+$/);
    const path = new URL(page.url()).pathname;
    return [path, `${path}/edit`, `${path}/print`];
}

for (const [device, viewport] of Object.entries({ desktop: { width: 1440, height: 900 }, phone: { width: 375, height: 812 } })) {
    test.describe(`Every page on a ${device}`, () => {
        test.use({ viewport });

        for (const theme of ['light', 'dark'] as const) {
            test(`admin, ${theme}`, async ({ page }) => {
                await page.addInitScript((value) => {
                    window.print = () => {};
                    localStorage.setItem('appearance', value);
                }, theme);
                await loginAsAdmin(page);
                const documentPages = await makeDocument(page);
                await visitAll(page, [...ADMIN_PAGES, ...documentPages], `${device}-${theme}-admin`);
            });
        }

        test('employee', async ({ page }) => {
            await loginAsUser(page);
            await visitAll(page, USER_PAGES, `${device}-user`);
        });
    });
}

test('the settings fields keep the focus while typing', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/settings');
    const name = page.getByLabel('اسم النائب بالعربية');
    await name.fill('');
    await name.click();
    await page.keyboard.type('نائب تجريبي');
    await expect(name).toHaveValue('نائب تجريبي');

    await page.getByRole('button', { name: 'حفظ الإعدادات' }).first().click();
    await expect(page.getByRole('status')).toHaveText('تم حفظ الإعدادات');
});
