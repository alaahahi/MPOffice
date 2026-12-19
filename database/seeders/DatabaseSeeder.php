<?php

namespace Database\Seeders;

use App\Models\OfficeSetting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $local = app()->environment('local', 'testing');
        $password = config('app.admin_password') ?: ($local ? 'password' : null);

        if (! $password && ! User::where('role', 'admin')->exists()) {
            throw new RuntimeException('Set ADMIN_PASSWORD in .env before the first seed.');
        }

        // firstOrCreate: seeding again never resets a password that was changed.
        if ($password) {
            User::firstOrCreate(
                ['email' => config('app.admin_email') ?: 'admin@mpoffice.test'],
                ['name' => 'مدير النظام', 'password' => Hash::make($password), 'role' => 'admin'],
            );
        }

        if ($local) {
            User::firstOrCreate(
                ['email' => 'user@mpoffice.test'],
                ['name' => 'مستخدم تجريبي', 'password' => Hash::make('password'), 'role' => 'user'],
            );
        }

        // Default office settings
        $defaults = [
            'office_name_ar'   => 'جمهورية العراق — مجلس النواب العراقي',
            'office_name_en'   => 'Republic of Iraq — Council of Representatives',
            'mp_name_ar'       => 'اسم النائب',
            'mp_name_en'       => 'MP Name',
            'mp_title_ar'      => 'النائب',
            'mp_title_en'      => 'Member of Parliament',
            'committee_ar'     => '',
            'committee_en'     => '',
            'phone'            => '',
            'email'            => '',
            'address'          => '',
            'print_margin_top' => '55',
        ];

        foreach ($defaults as $key => $value) {
            OfficeSetting::firstOrCreate(['key' => $key], ['value' => $value]);
        }
    }
}
