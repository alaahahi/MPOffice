<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('code') — {{ config('app.name') }}</title>
    <style>
        body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; font-family: system-ui, sans-serif; background: #e1e8e5; color: #233631; text-align: center; padding: 24px; box-sizing: border-box; }
        main { background: #fff; border-radius: 26px; padding: 48px 40px; max-width: 420px; }
        strong { display: block; font-size: 64px; color: #d5a42c; line-height: 1; }
        p { margin: 16px 0 28px; }
        a { display: inline-block; background: #405b53; color: #fff; text-decoration: none; border-radius: 999px; padding: 12px 28px; }
    </style>
</head>
<body>
    <main>
        <strong>@yield('code')</strong>
        <p>@yield('message')</p>
        <a href="/">العودة للرئيسية</a>
    </main>
</body>
</html>
