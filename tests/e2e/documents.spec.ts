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

test.describe('Documents — Letter layout', () => {
    test('number above date on the left, centred addressee and subject, the MP on the left', async ({ page }) => {
        await page.addInitScript(() => (window.print = () => {}));
        await startDraft(page, 'كتاب لفحص التنسيق');
        await page.locator('#doc-number').fill('ب/601');
        await page.getByPlaceholder('الأستاذ / الدكتور / السيد').fill('السيد وزير الصحة');
        await page.getByPlaceholder('موضوع الكتاب').fill('طلب معلومات');
        await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
        await page.waitForURL(/\/documents\/\d+$/);
        const show = new URL(page.url()).pathname;

        await page.goto(`${show}/print`);
        const sheet = (await page.locator('.official-doc').boundingBox())!;
        const box = async (id: string) => (await page.getByTestId(id).boundingBox())!;
        const middle = sheet.x + sheet.width / 2;

        const number = await box('doc-number');
        const date = await box('doc-date');
        await expect(page.getByTestId('doc-number')).toContainText('العدد: ب/601');
        expect(number.y + number.height).toBeLessThanOrEqual(date.y + 1);
        expect(number.x + number.width).toBeLessThan(middle);

        await expect(page.getByTestId('doc-to')).toHaveCSS('text-align', 'center');
        await expect(page.getByTestId('doc-subject')).toHaveCSS('text-align', 'center');

        const signature = await box('doc-signature');
        expect(signature.x + signature.width).toBeLessThan(middle);
    });

    test('a PNG uploaded in the settings stands in for the typed name', async ({ page }) => {
        const png = Buffer.from(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
            'base64',
        );
        const save = async () => {
            await page.getByRole('button', { name: 'حفظ الإعدادات' }).first().click();
            await expect(page.getByText('تم الحفظ بنجاح').first()).toBeVisible();
        };

        await page.goto('/admin/settings');
        await page.locator('#signature').setInputFiles({ name: 'name.png', mimeType: 'image/png', buffer: png });
        await save();
        await page.goto('/documents/create');
        await pickLetter(page);
        const image = page.getByTestId('doc-signature').locator('img');
        // The test server keeps uploads outside public/storage, so only the address is checked here.
        await expect(image).toHaveAttribute('src', /^\/storage\/office\/.+\.png$/);
        // Shown in gold unless that is switched off, on the letter and so on paper.
        await expect(image).toHaveCSS('filter', /url/);
        const gold = page.getByLabel('اعرضها باللون الذهبي');
        for (const [wanted, filter] of [[false, /^none$/], [true, /url/]] as const) {
            await page.goto('/admin/settings');
            await gold.setChecked(wanted);
            await save();
            await page.goto('/documents/create');
            await pickLetter(page);
            await expect(image).toHaveCSS('filter', filter);
        }

        await page.goto('/admin/settings');
        await page.getByRole('button', { name: 'إزالة الصورة' }).click();
        await save();
        await page.goto('/documents/create');
        await pickLetter(page);
        await expect(page.getByTestId('doc-signature')).not.toBeEmpty();
        await expect(image).toHaveCount(0);
    });
});

test.describe('Documents — Number, date and templates', () => {
    test('both are filled in, can be cleared to write by hand, and the next number moves on', async ({ page }) => {
        await startDraft(page, 'كتاب بدون عدد');
        const number = page.locator('#doc-number');
        const date = page.locator('#doc-date');
        const offered = await number.inputValue();
        expect(offered).toMatch(/^\d{4}\/\d{3}$/);
        await expect(date).toHaveValue(/^\d{4}\/\d{2}\/\d{2}$/);

        await number.fill('');
        await date.fill('');
        await expect(page.getByTestId('doc-number')).toHaveText(/^العدد:\s*$/);
        await expect(page.getByTestId('doc-date')).toHaveText(/^التاريخ:\s*$/);
        await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
        await page.waitForURL(/\/documents\/\d+$/);
        await expect(page.getByTestId('doc-number')).toHaveText(/^العدد:\s*$/);
        await expect(page.getByTestId('doc-date')).toHaveText(/^التاريخ:\s*$/);

        await page.goto('/documents/create');
        await pickLetter(page);
        expect(Number((await number.inputValue()).split('/')[1])).toBe(Number(offered.split('/')[1]) + 1);
    });

    test('a letter can be saved as a template and started from again', async ({ page }) => {
        await page.goto('/documents/create');
        await pickLetter(page);
        await page.getByPlaceholder('موضوع الكتاب').fill('شكر وتقدير للكليشة');
        await page.getByPlaceholder('اكتب نص الرسالة هنا...').fill('نشكر جهودكم المبذولة');
        await page.getByRole('button', { name: 'حفظ كقالب' }).click();
        await expect(page.getByLabel('اسم القالب')).toHaveValue('شكر وتقدير للكليشة');
        await page.getByRole('button', { name: 'حفظ القالب' }).click();
        await expect(page.getByLabel('اسم القالب')).toBeHidden();
        // What was being written is still there.
        await expect(page.getByPlaceholder('موضوع الكتاب')).toHaveValue('شكر وتقدير للكليشة');

        await page.getByRole('button', { name: 'تفريغ', exact: true }).click();
        await page.goto('/documents/create');
        await page.getByRole('button', { name: /شكر وتقدير للكليشة/ }).click();
        await expect(page.getByPlaceholder('موضوع الكتاب')).toHaveValue('شكر وتقدير للكليشة');
        await expect(page.getByPlaceholder('اكتب نص الرسالة هنا...')).toHaveValue('نشكر جهودكم المبذولة');
    });
});

test.describe('Documents — Log', () => {
    test('a deleted document still opens from the log, to look at only', async ({ page }) => {
        const title = 'كتاب محذوف من السجل';
        await startDraft(page, title);
        await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
        await page.waitForURL(/\/documents\/\d+$/);
        const id = page.url().split('/').pop();

        await page.goto('/admin/documents');
        page.once('dialog', (dialog) => dialog.accept());
        await page.locator('tr', { hasText: title }).locator('button.text-destructive').click();
        await expect(page.locator('tr', { hasText: title })).toHaveCount(0);

        await page.goto('/admin/logs');
        await page.locator(`a[href$="/documents/${id}"]`).first().click();
        await expect(page.getByRole('alert')).toContainText('محذوف');
        await expect(page.getByRole('heading', { name: title })).toBeVisible();
        await expect(page.getByRole('link', { name: 'تعديل' })).toHaveCount(0);
        await expect(page.getByRole('button', { name: 'إضافة ملف' })).toHaveCount(0);
    });
});

test.describe('Documents — Pre-printed paper', () => {
    async function setPreprinted(page: Page, on: boolean) {
        await page.goto('/admin/settings');
        await page.getByLabel('ورقنا مروّس جاهز').setChecked(on);
        await page.getByRole('button', { name: 'حفظ الإعدادات' }).first().click();
        await expect(page.getByRole('status')).toBeVisible();
    }

    test('only the letter is printed, with an editable greeting and ending and the copies at the foot', async ({ page }) => {
        await setPreprinted(page, true);
        await startDraft(page, 'كتاب على ورق مروّس');
        await page.getByPlaceholder('موضوع الكتاب').fill('تسهيل مهمة');
        await page.getByPlaceholder('اكتب نص الرسالة هنا...').fill('نرجو تفضلكم بالموافقة');
        await page.locator('#copies').fill('مكتب شؤون المواطنين / للحفظ');

        await expect(page.getByTestId('doc-greeting')).toHaveText('تحية طيبة وبعد...');
        await expect(page.getByTestId('doc-closing')).toHaveText('مع فائق الاحترام والتقدير');
        await page.getByLabel('التحية (اختياري)').fill('');
        await expect(page.getByTestId('doc-greeting')).toHaveCount(0);
        await page.getByLabel('الختام (اختياري)').fill('مع التقدير');
        await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
        await page.waitForURL(/\/documents\/\d+$/);

        await page.goto(`${page.url()}/print`);
        await expect(page.getByTestId('doc-closing')).toHaveText('مع التقدير');
        await expect(page.getByTestId('doc-greeting')).toHaveCount(0);
        await expect(page.getByText('إظهار الهيدر')).toHaveCount(0);
        await expect(page.getByText('الختم', { exact: true })).toHaveCount(0);

        const copies = (await page.getByTestId('doc-copies').boundingBox())!;
        const signature = (await page.getByTestId('doc-signature').boundingBox())!;
        expect(copies.y).toBeGreaterThan(signature.y + signature.height);
        expect(copies.y).toBeGreaterThan(850);

        const pdf = await page.pdf({ preferCSSPageSize: true });
        expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1);

        await setPreprinted(page, false);
    });
});

test('the date on the paper reads right to left, the year first', async ({ page }) => {
    await startDraft(page, 'اتجاه التاريخ');
    await page.locator('#doc-date').fill('2026/12/');

    // Where each part landed on the line.
    const at = await page.getByTestId('doc-date').locator('span').evaluate((span) => {
        const text = span.firstChild as Text;
        const left = (start: number) => {
            const range = document.createRange();
            range.setStart(text, start);
            range.setEnd(text, start + 1);
            return range.getBoundingClientRect().left;
        };

        return { year: left(text.data.indexOf('2026')), month: left(text.data.indexOf('12')), lastSlash: left(text.data.lastIndexOf('/')) };
    });

    expect(at.year).toBeGreaterThan(at.month);
    expect(at.month).toBeGreaterThan(at.lastSlash);
});

