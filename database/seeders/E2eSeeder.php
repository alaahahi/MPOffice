<?php

namespace Database\Seeders;

use App\Models\OfficeSetting;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/** Data for the browser tests. Refuses to run on any database but their own. */
class E2eSeeder extends Seeder
{
    public function run(): void
    {
        if (basename(DB::connection()->getDatabaseName()) !== 'e2e.sqlite') {
            throw new RuntimeException('E2eSeeder only runs against database/e2e.sqlite (is the config cached?).');
        }

        $this->call(DatabaseSeeder::class);

        // A footer only shows when there is contact information.
        OfficeSetting::where('key', 'phone')->update(['value' => '07700000000']);
    }
}
