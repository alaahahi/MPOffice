# رفع MPOffice على السيرفر

## المتطلبات
- PHP 8.4 أو أحدث (المكتبات المقفلة تحتاجه) مع: pdo_sqlite, mbstring, openssl, fileinfo, gd
- Composer. لا يلزم Node على السيرفر: مجلد `public/build` محفوظ في Git
- توجيه الدومين إلى مجلد `public` فقط، مع HTTPS

## الاستضافة الحالية (cPanel)
- PHP 8.4 للأوامر: `/opt/cpanel/ea-php84/root/usr/bin/php`
- هذه النسخة بلا إضافة `sodium`، لذلك: `composer install --no-dev -o --ignore-platform-req=ext-sodium`
- المراقبة (Monitor Hub) تعمل بدونها. لا تضبط `MONITOR_HUB_PUBLIC_KEY` قبل تفعيل `sodium`.
- cron كل دقيقة: `php artisan schedule:run`

## قبل الرفع (على جهازك)
بعد أي تعديل على الواجهة ابنِ ثم ارفع التعديلات مع `public/build`:
```
npm run build
git add -A
git commit
git push
```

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
git pull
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
