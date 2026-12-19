import { expect, Page, test } from '@playwright/test';
import { loginAsAdmin } from './helpers';

const title = (page: Page) => page.getByLabel('عنوان المستند');
const tray = (page: Page) => page.getByRole('button', { name: /^المسودات/ });
const pickLetter = (page: Page) => page.getByRole('button', { name: /كتاب رسمي/ }).click();

async function startDraft(page: Page, value: string) {
    await page.goto('/documents/create');
    await pickLetter(page);
    await title(page).fill(value);
    await expect(tray(page)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
});

test.describe('Documents — Create', () => {
    test('shows document type selector', async ({ page }) => {
        await page.goto('/documents/create');
        await expect(page.getByRole('heading', { name: 'اختر نوع المستند' })).toBeVisible();
    });

    test('selecting a type shows the form', async ({ page }) => {
        await page.goto('/documents/create');
        await pickLetter(page);
        await expect(title(page)).toBeVisible();
    });

    test('a draft survives leaving and is restored', async ({ page }) => {
        await startDraft(page, 'مستند للاختبار');
        await page.goto('/documents');
        await page.goto('/documents/create');
        await pickLetter(page);
        await expect(title(page)).toHaveValue('مستند للاختبار');
    });

    test('the floating button reopens a draft from another page', async ({ page }) => {
        await startDraft(page, 'مسودة من الزر العائم');
        await page.goto('/admin');
        await tray(page).click();
        await page.getByRole('link', { name: /مسودة من الزر العائم.*كتاب رسمي/ }).click();
        await expect(title(page)).toHaveValue('مسودة من الزر العائم');
    });

    test('a draft can be deleted from the floating button', async ({ page }) => {
        await startDraft(page, 'مسودة للحذف');
        page.on('dialog', (dialog) => dialog.accept());
        await tray(page).click();
        await page.getByTitle('حذف المسودة').click();
        await expect(tray(page)).toBeHidden();
        await expect(title(page)).toHaveValue('');
    });

    test('clear button empties the form', async ({ page }) => {
        await startDraft(page, 'شيء للمسح');
        await page.getByRole('button', { name: 'تفريغ', exact: true }).click();
        await expect(title(page)).toHaveValue('');
        await expect(tray(page)).toBeHidden();
    });

    test('the send button submits, not saves a draft', async ({ page }) => {
        let status: string | undefined;
        // The request is stopped here, so nothing is written to the database.
        await page.route('**/documents', async (route) => {
            if (route.request().method() !== 'POST') return route.continue();
            status = route.request().postDataJSON().status;
            await route.abort();
        });
        await startDraft(page, 'اختبار الإرسال');
        await page.getByRole('button', { name: 'إرسال', exact: true }).click();
        await expect.poll(() => status).toBe('submitted');
    });
});

test.describe('Users — Create', () => {
    test('keeps a draft without the password', async ({ page }) => {
        await page.goto('/admin/users/create');
        await page.getByLabel('الاسم الكامل').fill('موظف تجريبي');
        await page.getByLabel('كلمة المرور').fill('not-to-be-stored');
        await expect(tray(page)).toBeVisible();

        expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('not-to-be-stored');

        await page.goto('/admin');
        await page.goto('/admin/users/create');
        await expect(page.getByLabel('الاسم الكامل')).toHaveValue('موظف تجريبي');
        await expect(page.getByLabel('كلمة المرور')).toHaveValue('');
    });
});

test.describe('Documents — List', () => {
    test('admin documents list loads', async ({ page }) => {
        await page.goto('/admin/documents');
        await expect(page.getByRole('heading', { name: 'كل المستندات' })).toBeVisible();
    });

    test('search filters results', async ({ page }) => {
        await page.goto('/admin/documents');
        await page.getByPlaceholder(/بحث/).fill('xyz_nonexistent_query');
        await expect(page.getByText('لا توجد مستندات')).toBeVisible();
    });
});

test.describe('Documents — Attachments', () => {
    test('the list shows a thumbnail for an image and a tile for a PDF', async ({ page }) => {
        await startDraft(page, 'مستند بمرفقات');
        await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
        await page.waitForURL(/\/documents\/\d+$/);

        const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
        await page.locator('input[type=file]').setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: png });
        await expect(page.getByText('photo.png')).toBeVisible();
        await page.locator('input[type=file]').setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF') });
        await expect(page.getByText('scan.pdf')).toBeVisible();

        for (const list of ['/documents', '/admin/documents']) {
            await page.goto(list);
            const row = page.getByRole('row').filter({ hasText: 'مستند بمرفقات' });
            await expect(row.getByTitle('scan.pdf')).toContainText('PDF');
            // The picture really loads, not just its box.
            await expect.poll(() => row.getByTitle('photo.png').locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
        }
    });
});

test.describe('Documents — Internal fields', () => {
    test('show in the list, can be searched and are never printed', async ({ page }) => {
        await page.addInitScript(() => (window.print = () => {}));
        await startDraft(page, 'مستند بملاحظة');
        await page.getByLabel('اسم المستفيد').fill('كرار البغدادي');
        await page.getByPlaceholder('ملاحظات للاستخدام الداخلي...').fill('يراجع يوم الأحد');
        await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
        await page.waitForURL(/\/documents\/\d+$/);
        const show = new URL(page.url()).pathname;

        for (const list of ['/documents', '/admin/documents']) {
            await page.goto(list);
            const row = page.getByRole('row').filter({ hasText: 'مستند بملاحظة' });
            await expect(row).toContainText('كرار البغدادي');
            await expect(row).toContainText('يراجع يوم الأحد');

            await page.getByRole('searchbox').fill('لا يوجد شيء بهذا');
            await expect(row).toBeHidden();
            await page.getByRole('searchbox').fill('يوم الأحد');
            await expect(row).toBeVisible();
            await expect(page.getByRole('searchbox')).toBeFocused();
        }

        // Typing a phrase letter by letter costs one request.
        await page.goto('/documents');
        let searches = 0;
        page.on('request', (request) => request.url().includes('search=') && searches++);
        await page.getByRole('searchbox').pressSequentially('يوم الأحد', { delay: 80 });
        await expect.poll(() => searches).toBe(1);
        await page.waitForTimeout(800);
        expect(searches).toBe(1);

        // Printing opens its own tab and leaves the list where it was, from both lists and the document.
        for (const from of ['/documents', '/admin/documents', show]) {
            await page.goto(from);
            const scope = from === show ? page.getByRole('main') : page.getByRole('row').filter({ hasText: 'مستند بملاحظة' });
            const opened = page.context().waitForEvent('page');
            await scope.locator('a[href$="/print"]').click();
            const tab = await opened;
            await expect(tab).toHaveURL(/\/print$/);
            await tab.close();
            expect(new URL(page.url()).pathname).toBe(from);
        }

        await page.goto(`${show}/print`);
        await expect(page.getByRole('button', { name: 'طباعة' })).toBeVisible();
        await expect(page.getByText('كرار البغدادي')).toHaveCount(0);
        await expect(page.getByText('يراجع يوم الأحد')).toHaveCount(0);
    });
});
