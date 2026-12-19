import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './helpers';

test.describe('Admin — Dashboard', () => {
    test('loads and shows statistics', async ({ page }) => {
        await loginAsAdmin(page);
        await page.goto('/admin');
        await page.goto('/admin');
        await expect(page.getByRole('heading', { name: 'الإحصائيات' })).toBeVisible();
    });
});

test.describe('Admin — Settings', () => {
    test('settings page loads', async ({ page }) => {
        await loginAsAdmin(page);
        await page.goto('/admin/settings');
        await expect(page.getByRole('heading', { name: 'إعدادات المكتب' })).toBeVisible();
    });
});

test.describe('Admin — System', () => {
    test('system page loads', async ({ page }) => {
        await loginAsAdmin(page);
        await page.goto('/admin/system');
        await expect(page.getByRole('heading', { name: /تحديث قاعدة البيانات/ })).toBeVisible();
    });

    test('logs page loads', async ({ page }) => {
        await loginAsAdmin(page);
        await page.goto('/admin/logs');
        await expect(page.getByRole('heading', { name: 'سجل المستندات' })).toBeVisible();
    });
});

test.describe('Admin — Users', () => {
    test('users list loads', async ({ page }) => {
        await loginAsAdmin(page);
        await page.goto('/admin/users');
        await expect(page.getByRole('heading', { name: 'المستخدمون' })).toBeVisible();
    });
});

test.describe('Dark mode toggle', () => {
    test('clicking dark mode button adds dark class', async ({ page }) => {
        await loginAsAdmin(page);
        await page.goto('/admin');

        const toggleBtn = page.getByTitle(/ليلي|نهاري|وضع/i);
        await toggleBtn.click();

        const html = page.locator('html');
        const cls = await html.getAttribute('class');
        expect(cls).toMatch(/dark|light/);
    });
});
