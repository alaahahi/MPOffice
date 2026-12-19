import { expect, Page, test } from '@playwright/test';
import { loginAsAdmin, loginAsUser } from './helpers';

const OFFICE = 'مجلس النواب العراقي';
const PHONE = '07700000000';

async function addTemplate(page: Page, name: string) {
    await page.goto('/admin/templates');
    await page.getByLabel('اسم القالب').fill(name);
    await page.getByLabel('الموضوع').fill('شكر وتقدير');
    await page.getByLabel('نص القالب').fill('نشكر {اسم الموظف} على جهوده.');
    await page.getByRole('button', { name: 'إضافة القالب' }).click();
    await expect(page.getByRole('listitem').filter({ hasText: name })).toBeVisible();
}

test.describe('Templates', () => {
    test('an admin adds, edits and deletes a template', async ({ page }) => {
        await loginAsAdmin(page);
        await addTemplate(page, 'قالب للتعديل');

        const row = page.getByRole('listitem').filter({ hasText: 'قالب للتعديل' });
        await row.getByTitle('تعديل').click();
        await page.getByLabel('اسم القالب').fill('قالب معدل');
        await page.getByRole('button', { name: 'حفظ التعديل' }).click();
        const edited = page.getByRole('listitem').filter({ hasText: 'قالب معدل' });
        await expect(edited).toBeVisible();

        page.on('dialog', (dialog) => dialog.accept());
        await edited.getByTitle('حذف').click();
        await expect(edited).toBeHidden();
    });

    test('added templates can be edited and deleted from their cards, the built-in types cannot', async ({ page }) => {
        await loginAsAdmin(page);
        await addTemplate(page, 'قالب البطاقة');

        await page.goto('/documents/create');
        const card = (name: string) => page.locator('div.group').filter({ hasText: name });
        await expect(card('كتاب رسمي').first().getByTitle('حذف القالب')).toHaveCount(0);

        await card('قالب البطاقة').getByTitle('تعديل القالب').click();
        await expect(page.getByLabel('اسم القالب')).toHaveValue('قالب البطاقة');
        await page.getByLabel('اسم القالب').fill('بطاقة معدلة');
        await page.getByRole('button', { name: 'حفظ التعديل' }).click();
        await expect(page.getByRole('listitem').filter({ hasText: 'بطاقة معدلة' })).toBeVisible();

        await page.goto('/documents/create');
        page.on('dialog', (dialog) => dialog.accept());
        await card('بطاقة معدلة').getByTitle('حذف القالب').click();
        await expect(card('بطاقة معدلة')).toHaveCount(0);
        await expect(page.getByRole('heading', { name: 'اختر نوع المستند' })).toBeVisible();

        // Employees get the cards without the buttons.
        await addTemplate(page, 'قالب للموظفين');
        await page.context().clearCookies();
        await loginAsUser(page);
        await page.goto('/documents/create');
        await expect(card('قالب للموظفين')).toBeVisible();
        await expect(page.getByTitle('حذف القالب')).toHaveCount(0);
    });

    test('a user cannot manage templates', async ({ page }) => {
        await loginAsUser(page);
        const response = await page.goto('/admin/templates');
        expect(response?.status()).toBe(403);
    });

    test('a document from a template prints its text without header or footer', async ({ page }) => {
        // The print page opens the print dialog by itself.
        await page.addInitScript(() => (window.print = () => {}));
        await loginAsAdmin(page);
        await addTemplate(page, 'كتاب شكر');

        await page.goto('/documents/create');
        await page.getByRole('button', { name: /كتاب شكر/ }).click();
        await page.getByLabel('عنوان المستند').fill('شكر لموظف');
        await page.getByLabel('اسم الموظف').fill('سامر');
        await expect(page.getByText('نشكر سامر على جهوده.')).toBeVisible();

        await page.getByRole('button', { name: 'إرسال', exact: true }).click();
        await page.waitForURL(/\/documents\/\d+$/);
        await expect(page.getByText('كتاب شكر').first()).toBeVisible();

        await page.goto(`${new URL(page.url()).pathname}/print`);
        await page.emulateMedia({ media: 'print' });

        await expect(page.getByText('نشكر سامر على جهوده.')).toBeVisible();
        await expect(page.getByText(OFFICE)).toBeHidden();
        await expect(page.getByText(PHONE)).toBeHidden();
        await expect(page.getByRole('button', { name: 'طباعة' })).toBeHidden();

        // Back on screen, ticking the box brings the header and footer back.
        await page.emulateMedia({ media: 'screen' });
        // With the header printed by us, the space left for pre-printed paper goes; without it, it returns.
        const margin = page.getByLabel('المسافة (mm):');
        await expect(margin).toHaveValue('55');
        await page.getByLabel('إظهار الهيدر').check();
        await expect(margin).toHaveValue('0');
        await page.getByLabel('إظهار الهيدر').uncheck();
        await expect(margin).toHaveValue('55');
        await page.getByLabel('إظهار الهيدر').check();
        await page.emulateMedia({ media: 'print' });
        await expect(page.getByText(OFFICE)).toBeVisible();
        await expect(page.getByText(PHONE)).toBeVisible();
    });
});
