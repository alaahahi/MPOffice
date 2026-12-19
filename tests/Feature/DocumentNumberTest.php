<?php

namespace Tests\Feature;

use App\Models\Document;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DocumentNumberTest extends TestCase
{
    use RefreshDatabase;

    private function write(array $extra = []): Document
    {
        $this->post('/documents', ['type' => 'كتاب_رسمي', 'title' => 'ك', 'status' => 'draft', 'data' => []] + $extra)
            ->assertSessionHasNoErrors();

        return Document::latest('id')->first();
    }

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2026-12-19 10:00:00');
        $this->actingAs(User::factory()->create(['role' => 'user']));
    }

    public function test_numbers_are_automatic_and_a_blank_one_still_uses_its_place(): void
    {
        $this->assertSame('2026/001', $this->write(['auto_number' => true, 'doc_number' => ''])->doc_number);
        $this->assertNull($this->write(['auto_number' => false, 'doc_number' => ''])->doc_number);
        $this->assertSame('2026/003', $this->write(['auto_number' => true])->doc_number);
    }

    public function test_a_typed_number_is_kept_and_the_count_continues_after_it(): void
    {
        $this->assertSame('ب/601', $this->write(['doc_number' => 'ب/601'])->doc_number);
        $this->assertSame('2026/001', $this->write()->doc_number);
        $this->write(['doc_number' => '2026/050']);
        $this->assertSame('2026/051', $this->write()->doc_number);
    }

    public function test_correcting_a_mistyped_number_does_not_move_the_count(): void
    {
        $document = $this->write(['doc_number' => '2026/5000']);

        $this->put("/documents/{$document->id}", ['title' => 'ك', 'status' => 'draft', 'data' => [], 'doc_number' => '2026/005'])
            ->assertSessionHasNoErrors();

        $this->assertSame('2026/006', $this->write()->doc_number);
    }

    public function test_clearing_or_deleting_never_frees_a_number(): void
    {
        // Made before the counter existed.
        $old = Document::create(['user_id' => auth()->id(), 'type' => 'كتاب_رسمي', 'title' => 'قديم', 'doc_number' => '2026/007', 'data' => []]);

        $this->put("/documents/{$old->id}", ['title' => 'قديم', 'status' => 'draft', 'data' => [], 'doc_number' => ''])
            ->assertSessionHasNoErrors();
        $this->assertNull($old->refresh()->doc_number);

        $next = $this->write();
        $this->assertSame('2026/008', $next->doc_number);
        Document::withoutEvents(fn () => $next->forceDelete());
        $this->assertSame('2026/009', Document::nextDocNumber());
    }
}
