<?php

namespace Tests\Feature;

use App\Models\Scan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ScanTest extends TestCase
{
    use RefreshDatabase;

    public function test_scans_are_uploaded_listed_opened_and_deleted_by_their_owner_or_an_admin(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create(['role' => 'user']);
        $other = User::factory()->create(['role' => 'user']);

        $this->actingAs($owner)->post('/scans', [
            'files' => [UploadedFile::fake()->image('ورقة.jpg'), UploadedFile::fake()->create('كتاب.pdf', 100, 'application/pdf')],
            'note'  => 'وارد',
        ])->assertSessionHasNoErrors();

        $this->assertSame(['ورقة', 'كتاب'], Scan::orderBy('id')->pluck('title')->all());
        $scan = Scan::first();
        Storage::disk('local')->assertExists($scan->path);

        $this->get('/scans')->assertOk()->assertInertia(fn ($page) => $page->has('scans.data', 2));
        $this->get('/scans?search=كتاب')->assertInertia(fn ($page) => $page->has('scans.data', 1));
        $this->get("/scans/{$scan->id}")->assertOk();

        $this->actingAs($other);
        $this->get('/scans')->assertInertia(fn ($page) => $page->has('scans.data', 0));
        $this->get("/scans/{$scan->id}")->assertForbidden();
        $this->delete("/scans/{$scan->id}")->assertForbidden();

        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin)->delete("/admin/users/{$owner->id}");
        $this->assertModelExists($owner);
        $this->delete("/scans/{$scan->id}")->assertSessionHasNoErrors();
        Storage::disk('local')->assertMissing($scan->path);
    }

    public function test_only_pictures_and_pdfs_are_accepted(): void
    {
        Storage::fake('local');

        $this->actingAs(User::factory()->create())
            ->post('/scans', ['files' => [UploadedFile::fake()->create('a.exe', 10)]])
            ->assertSessionHasErrors('files.0');

        $this->assertSame(0, Scan::count());
    }
}
