<?php

namespace Tests\Feature;

use App\Models\DocumentTemplate;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DocumentTemplateTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_admins_can_add_templates(): void
    {
        $template = ['name' => 'كتاب شكر', 'body' => 'نشكر {الاسم}'];

        $this->actingAs(User::factory()->create(['role' => 'user']))
            ->post('/admin/templates', $template)
            ->assertForbidden();

        $this->actingAs(User::factory()->create(['role' => 'admin']))
            ->post('/admin/templates', $template)
            ->assertSessionHasNoErrors();

        $this->assertSame(1, DocumentTemplate::count());
    }

    public function test_a_document_from_a_template_is_labelled_with_its_name(): void
    {
        $user = User::factory()->create(['role' => 'user']);

        $this->actingAs($user)->post('/documents', [
            'type'   => 'كتاب_رسمي',
            'title'  => 'شكر',
            'status' => 'draft',
            'data'   => ['template_id' => '1', 'template_name' => 'كتاب شكر', 'body' => 'نص'],
        ])->assertSessionHasNoErrors();

        $this->assertSame('كتاب شكر', $user->documents()->first()->type_label);
    }
}
