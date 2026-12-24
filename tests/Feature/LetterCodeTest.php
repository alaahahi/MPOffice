<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LetterCodeTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_printed_code_shows_nothing_to_strangers(): void
    {
        $owner = User::factory()->create(['role' => 'user']);
        $document = $owner->documents()->create(['type' => 'كتاب_رسمي', 'title' => 'سري', 'data' => []]);
        $code = "/v/{$document->qr_token}";

        $this->assertSame(32, strlen($document->qr_token));
        $this->get($code)->assertRedirect('/login')->assertDontSee('سري');

        $this->actingAs(User::factory()->create(['role' => 'user']))->get($code)->assertForbidden();
        $this->actingAs($owner)->get($code)->assertRedirect("/documents/{$document->id}");
        $this->get('/v/'.str_repeat('x', 32))->assertNotFound();
    }

    public function test_the_full_copy_is_asked_for_in_the_address(): void
    {
        $owner = User::factory()->create(['role' => 'user']);
        $document = $owner->documents()->create(['type' => 'كتاب_رسمي', 'title' => 'ك', 'data' => []]);
        $this->actingAs($owner);

        $this->get("/documents/{$document->id}/print")->assertInertia(fn ($page) => $page->where('fullCopy', false));
        $this->get("/documents/{$document->id}/print?copy=1")->assertInertia(fn ($page) => $page->where('fullCopy', true));
    }
}
