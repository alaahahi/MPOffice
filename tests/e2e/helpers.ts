import { Page } from '@playwright/test';

export const ADMIN = { email: 'admin@mpoffice.test', password: 'password' };
export const USER  = { email: 'user@mpoffice.test',  password: 'password' };

export async function login(page: Page, email: string, password: string) {
    await page.goto('/login');
    await page.getByLabel('البريد الإلكتروني').fill(email);
    await page.getByLabel('كلمة المرور').fill(password);
    await page.getByRole('button', { name: 'دخول' }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/login'));
}

export async function loginAsAdmin(page: Page) {
    return login(page, ADMIN.email, ADMIN.password);
}

export async function loginAsUser(page: Page) {
    return login(page, USER.email, USER.password);
}
