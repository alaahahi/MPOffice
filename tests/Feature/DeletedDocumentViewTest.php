<?php

namespace Tests\Feature;

use App\Models\Document;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DeletedDocumentViewTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_an_admin_can_open_a_deleted_document_from_the_log(): void
    {
        $owner = User::factory()->create(['role' => 'user']);
        $this->actingAs($owner);
        $document = $owner->documents()->create(['type' => 'كتاب_رسمي', 'title' => 'محذوف', 'data' => []]);
        $document->delete();

        $this->get("/documents/{$document->id}")->assertNotFound();

        $this->actingAs(User::factory()->create(['role' => 'admin']));
        $this->get("/documents/{$document->id}")->assertOk()
            ->assertInertia(fn ($page) => $page->whereNot('document.deleted_at', null));
        $this->get('/admin/logs')->assertOk()
            ->assertInertia(fn ($page) => $page->where('logs.0.document.deleted', true));

        // Looking is all: a deleted document cannot be edited or printed.
        $this->get("/documents/{$document->id}/edit")->assertNotFound();
        $this->get("/documents/{$document->id}/print")->assertNotFound();
        $this->assertTrue(Document::withTrashed()->find($document->id)->trashed());
    }
}
