import { expect, Page, test } from '@playwright/test';
import { loginAsAdmin } from './helpers';

// A one-pixel picture, for the uploads.
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+P+/HgAFhAJ/wlseKgAAAABJRU5ErkJggg==', 'base64');
const picture = { name: 'ورقة.png', mimeType: 'image/png', buffer: PIXEL };

test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
});

async function startLetter(page: Page, title: string) {
    await page.goto('/documents/create');
    await page.getByRole('button', { name: /كتاب رسمي/ }).click();
    await page.getByLabel('عنوان المستند').fill(title);
    await page.getByPlaceholder('الأستاذ / الدكتور / السيد').fill('المديرية العامة');
    await page.getByPlaceholder('اكتب نص الرسالة هنا...').fill('نرجو الموافقة على الطلب');
}

/** Selects words of one line of the letter, as dragging over them would. */
async function select(page: Page, part: string, words: string) {
    await page.evaluate(
        ([part, words]) => {
            const element = document.querySelector(`[data-part="${part}"]`)!;
            const start = element.textContent!.indexOf(words);
            const end = start + words.length;
            const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
            const range = document.createRange();
            let at = 0;
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                const length = node.textContent!.length;
                if (start >= at && start < at + length) range.setStart(node, start - at);
                if (end > at && end <= at + length) range.setEnd(node, end - at);
                at += length;
            }
            window.getSelection()!.removeAllRanges();
            window.getSelection()!.addRange(range);
        },
        [part, words],
    );
}

const word = (page: Page) => page.locator('[data-part="body"] span', { hasText: 'الموافقة' });

test('selected words are formatted on the letter and stay formatted as the text changes', async ({ page }) => {
    await startLetter(page, 'كتاب منسّق');
    const bold = page.getByRole('button', { name: 'عريض' });
    await expect(bold).toBeDisabled();

    await select(page, 'body', 'الموافقة');
    await bold.click();
    await page.getByLabel('حجم الخط').selectOption('24');
    await expect(word(page)).toHaveText('الموافقة');
    await expect(word(page)).toHaveCSS('font-weight', '700');
    await expect(word(page)).toHaveCSS('font-size', '24px');

    await select(page, 'to', 'المديرية');
    await page.getByRole('button', { name: 'محاذاة لليمين' }).click();
    await expect(page.locator('[data-part="to"]')).toHaveCSS('text-align', 'right');

    await page.getByPlaceholder('اكتب نص الرسالة هنا...').fill('تحية، نرجو الموافقة على الطلب المرفق');
    await expect(word(page)).toHaveText('الموافقة');
    await expect(word(page)).toHaveCSS('font-weight', '700');

    await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
    await page.waitForURL(/\/documents\/\d+$/);
    await expect(word(page)).toHaveCSS('font-size', '24px');
    await expect(page.locator('[data-part="to"]')).toHaveCSS('text-align', 'right');

    await page.goto(`${page.url()}/edit`);
    await select(page, 'body', 'الموافقة');
    await page.getByRole('button', { name: 'مسح التنسيق' }).click();
    await expect(page.locator('[data-part="body"] span')).toHaveCount(1);
    await expect(word(page)).toHaveCSS('font-weight', '400');
});

test('the printed code opens the letter for the office only, and the saved copy shows the whole paper', async ({ page, browser }) => {
    await startLetter(page, 'كتاب برمز');
    await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
    await page.waitForURL(/\/documents\/\d+$/);
    const address = page.url();

    const code = (await page.getByRole('img', { name: 'رمز الكتاب' }).getAttribute('data-value'))!;
    expect(code).toMatch(/\/v\/[A-Za-z0-9]{32}$/);
    await page.goto(code);
    await expect(page).toHaveURL(address);

    const stranger = await (await browser.newContext()).newPage();
    await stranger.goto(code);
    await expect(stranger).toHaveURL(/\/login$/);
    await expect(stranger.locator('body')).not.toContainText('كتاب برمز');

    await page.goto('/admin/settings');
    await page.locator('#letterhead').setInputFiles(picture);
    await page.getByRole('button', { name: 'حفظ الإعدادات' }).first().click();
    await expect(page.getByRole('status')).toBeVisible();

    await page.goto(`${address}/print?copy=1`);
    await expect(page.getByTestId('paper')).toBeAttached();
    await expect(page.getByText('الختم', { exact: true })).toHaveCount(0);
    await page.goto(`${address}/print`);
    await expect(page.getByTestId('paper')).toHaveCount(0);

    await page.goto('/admin/settings');
    await page.getByRole('button', { name: 'إزالة', exact: true }).click();
    await page.getByRole('button', { name: 'حفظ الإعدادات' }).first().click();
    await expect(page.getByRole('status')).toBeVisible();
});

test('a file is attached and previewed in a pop-up from the list of documents', async ({ page }) => {
    await startLetter(page, 'كتاب بمرفق من القائمة');
    await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
    await page.waitForURL(/\/documents\/\d+$/);

    for (const list of ['/documents', '/admin/documents']) {
        await page.goto(list);
        await page.getByRole('row').filter({ hasText: 'كتاب بمرفق من القائمة' }).getByRole('button', { name: 'إرفاق ملف' }).click();
        const popup = page.getByRole('dialog');
        const preview = popup.getByTestId('attachment-preview');

        await popup.locator('input[type=file]').setInputFiles(picture);
        await expect(preview.locator('img')).toBeVisible();
        await popup.locator('input[type=file]').setInputFiles({ name: 'ملف.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF') });
        await expect(preview.locator('iframe')).toBeVisible();
        await popup.locator('input[type=file]').setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
        await expect(popup.getByRole('alert')).toContainText('PDF');

        for (const name of [picture.name, 'ملف.pdf']) {
            page.once('dialog', (dialog) => dialog.accept());
            await popup.locator('div.rounded-lg', { hasText: name }).last().locator('button.text-destructive').click();
            await expect(popup.getByText(name)).toHaveCount(0);
        }
        await page.keyboard.press('Escape');
        await expect(popup).toHaveCount(0);
    }
});

test('the words before the addressee and the subject can be changed or removed', async ({ page }) => {
    await startLetter(page, 'كتاب بدون إلى');
    await page.getByPlaceholder('موضوع الكتاب').fill('نقل');
    const to = page.locator('[data-part="to"]');
    const subject = page.locator('[data-part="subject"]');
    await expect(to).toHaveText('إلى / المديرية العامة');
    await expect(subject).toHaveText('م / نقل');

    await page.getByLabel('الكلمة قبل المرسَل إليه').fill('');
    await page.getByLabel('الكلمة قبل الموضوع').fill('الموضوع:');
    await expect(to).toHaveText('المديرية العامة');
    await expect(subject).toHaveText('الموضوع: نقل');
    await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
    await page.waitForURL(/\/documents\/\d+$/);
    await expect(to).toHaveText('المديرية العامة');
    await expect(subject).toHaveText('الموضوع: نقل');

    await page.goto(`${page.url()}/edit`);
    await expect(page.getByLabel('الكلمة قبل المرسَل إليه')).toHaveValue('');
    await page.getByLabel('الكلمة قبل الموضوع').fill('');
    await expect(subject).toHaveText('نقل');
});

test('the name of the MP can be left off the printed paper', async ({ page }) => {
    const setPrinted = async (printed: boolean) => {
        await page.goto('/admin/settings');
        await page.getByLabel('اطبع اسم النائب على الورق').setChecked(printed);
        await page.getByRole('button', { name: 'حفظ الإعدادات' }).first().click();
        await expect(page.getByText('تم الحفظ بنجاح').first()).toBeVisible();
    };

    await startLetter(page, 'كتاب بلا اسم');
    await page.getByRole('button', { name: 'حفظ كمسودة' }).click();
    await page.waitForURL(/\/documents\/\d+$/);
    const letter = page.url();
    const name = page.getByTestId('doc-signature');

    await setPrinted(false);
    await page.goto(`${letter}/print`);
    await expect(name).toBeHidden();
    // The screen and the saved copy still carry it.
    await page.goto(`${letter}/print?copy=1`);
    await expect(name).toBeVisible();
    await page.goto(letter);
    await expect(name).toBeVisible();

    await setPrinted(true);
    await page.goto(`${letter}/print`);
    await expect(name).toBeVisible();
});

