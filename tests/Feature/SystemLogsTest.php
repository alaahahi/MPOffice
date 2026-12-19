<?php

namespace Tests\Feature;

use App\Models\Document;
use App\Models\DocumentLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class SystemLogsTest extends TestCase
{
    use RefreshDatabase;

    private string $storage;

    protected function setUp(): void
    {
        parent::setUp();

        // A throwaway storage folder, so the real laravel.log is never emptied by tests.
        $this->storage = sys_get_temp_dir().'/mpoffice-test-'.uniqid();
        File::makeDirectory($this->storage.'/logs', recursive: true);
        $this->app->useStoragePath($this->storage);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->storage);

        parent::tearDown();
    }

    private function seedLogs(): Document
    {
        File::put(storage_path('logs/laravel.log'), "[2026-01-01] local.ERROR: boom\n");

        return Document::create([
            'user_id' => User::factory()->create()->id,
            'type'    => 'كتاب_رسمي',
            'title'   => 'اختبار',
            'data'    => [],
            'status'  => 'draft',
        ]);
    }

    public function test_admin_can_empty_both_logs_without_touching_documents(): void
    {
        $document = $this->seedLogs();
        $admin = User::factory()->create(['role' => 'admin']);
        $this->assertSame(1, DocumentLog::count());

        $this->actingAs($admin)->delete('/admin/logs')->assertRedirect();
        $this->actingAs($admin)->delete('/admin/system/error-log')->assertRedirect();

        $this->assertSame(0, DocumentLog::count());
        $this->assertSame('', File::get(storage_path('logs/laravel.log')));
        $this->assertModelExists($document);
    }

    public function test_regular_user_cannot_empty_the_logs(): void
    {
        $this->seedLogs();
        $user = User::factory()->create(['role' => 'user']);

        $this->actingAs($user)->delete('/admin/logs')->assertForbidden();
        $this->actingAs($user)->delete('/admin/system/error-log')->assertForbidden();

        $this->assertSame(1, DocumentLog::count());
        $this->assertNotSame('', File::get(storage_path('logs/laravel.log')));
    }
}
