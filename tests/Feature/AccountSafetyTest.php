<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AccountSafetyTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_user_with_documents_cannot_be_deleted(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $author = User::factory()->create(['role' => 'user']);
        $document = $author->documents()->create(['type' => 'كتاب_رسمي', 'title' => 'x', 'data' => [], 'status' => 'draft']);
        $document->delete(); // Even a trashed document is kept.

        $this->actingAs($admin)->delete("/admin/users/{$author->id}")->assertSessionHas('error');

        $this->assertNotNull($author->fresh());
    }

    public function test_an_admin_cannot_demote_themselves(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->put("/admin/users/{$admin->id}", ['name' => $admin->name, 'email' => $admin->email, 'role' => 'user'])
            ->assertSessionHasErrors('role');

        $this->assertTrue($admin->fresh()->isAdmin());
    }

    public function test_seeding_again_keeps_a_changed_password(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::where('role', 'admin')->first();
        $admin->update(['password' => Hash::make('changed-password')]);

        $this->seed(DatabaseSeeder::class);

        $this->assertTrue(Hash::check('changed-password', $admin->fresh()->password));
    }

    public function test_validation_messages_are_arabic(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)->post('/admin/users', [])
            ->assertSessionHasErrors(['name' => 'حقل الاسم مطلوب.']);
    }
}
