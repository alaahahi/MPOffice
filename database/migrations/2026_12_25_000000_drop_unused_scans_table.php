<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** The scans tab gave way to attaching files to the document itself. */
    public function up(): void
    {
        // Left alone if anything was ever uploaded there.
        if (Schema::hasTable('scans') && DB::table('scans')->doesntExist()) {
            Schema::drop('scans');
        }
    }

    public function down(): void {}
};
