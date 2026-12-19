# رفع MPOffice على السيرفر

## المتطلبات
- PHP 8.2 أو أحدث مع: pdo_sqlite, mbstring, openssl, fileinfo, gd
- Composer. لا يلزم Node على السيرفر إذا رفعت مجلد `public/build`
- توجيه الدومين إلى مجلد `public` فقط، مع HTTPS

## قبل الرفع (على جهازك)
```
npm run build
```
ارفع المشروع **بدون**: `node_modules`, `vendor`, `.env`, `database/*.sqlite`, `storage/logs/*`, `storage/app/backups`, `storage/e2e`, `test-results`, `playwright-report`, `public/hot`.

## أول مرة على السيرفر
1. انسخ `.env.example` إلى `.env` وعدّل `APP_URL` و `ADMIN_EMAIL` و `ADMIN_PASSWORD` (كلمة قوية).
2. ثم:
```
composer install --no-dev --optimize-autoloader
php artisan key:generate
touch database/database.sqlite
php artisan migrate --force
php artisan db:seed --force
php artisan storage:link
php artisan config:cache
php artisan route:cache
php artisan view:cache
```
3. يجب أن تكون `storage`, `bootstrap/cache`, `database` قابلة للكتابة.
4. بعد أول دخول امسح `ADMIN_PASSWORD` من `.env` ثم أعد `php artisan config:cache`.
5. من "إعدادات المكتب" عبّئ الأسماء والشعار.

## عند كل تحديث
```
php artisan down
composer install --no-dev --optimize-autoloader
php artisan migrate --force
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan up
```
(المايجريشن متاح أيضاً من صفحة "النظام".)

## النسخ الاحتياطي (يومياً)
- `database/database.sqlite`
- `storage/app` (المرفقات والشعار)
- `.env`

## ملاحظات
- حسابات الموظفين ينشئها المدير فقط؛ لا يوجد تسجيل عام.
- "نسيت كلمة المرور" يحتاج إعداد بريد (SMTP) في `.env`.
