import { test, expect } from '@playwright/test';
import { ADMIN, login } from './helpers';

test.describe('Authentication', () => {
    test('shows login page at /', async ({ page }) => {
        await page.goto('/login');
        await expect(page.getByRole('heading', { name: /تسجيل الدخول/i })).toBeVisible();
    });

    test('admin can log in and reaches dashboard', async ({ page }) => {
        await login(page, ADMIN.email, ADMIN.password);
        await expect(page).toHaveURL(/\/documents\/create$/);
    });

    test('shows error on wrong credentials', async ({ page }) => {
        await page.goto('/login');
        await page.getByLabel('البريد الإلكتروني').fill('wrong@example.com');
        await page.getByLabel('كلمة المرور').fill('wrongpassword');
        await page.getByRole('button', { name: 'دخول' }).click();
        await expect(page.getByText(/بيانات الاعتماد|لم نتمكن/i)).toBeVisible();
    });

    test('logout works', async ({ page }) => {
        await login(page, ADMIN.email, ADMIN.password);
        await page.getByRole('button', { name: ADMIN.email }).click();
        await page.getByRole('menuitem', { name: 'تسجيل الخروج' }).click();
        await expect(page).toHaveURL(/login/);
    });
});
