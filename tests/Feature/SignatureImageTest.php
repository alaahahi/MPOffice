<?php

namespace Tests\Feature;

use App\Models\OfficeSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SignatureImageTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_signature_is_a_png_that_can_be_replaced_and_removed(): void
    {
        Storage::fake('public');
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        $save = fn (array $data) => $this->post(route('admin.settings.update'), $data);

        $save(['signature' => UploadedFile::fake()->image('name.jpg')])->assertSessionHasErrors('signature');
        $this->assertSame('', OfficeSetting::get('signature_path'));

        $save(['signature' => UploadedFile::fake()->image('name.png')])->assertSessionHasNoErrors();
        $first = OfficeSetting::get('signature_path');
        Storage::disk('public')->assertExists($first);

        // Saving other settings leaves the image alone.
        $save(['mp_name_ar' => 'اسم', 'remove_signature' => ''])->assertSessionHasNoErrors();
        $this->assertSame($first, OfficeSetting::get('signature_path'));

        $save(['signature' => UploadedFile::fake()->image('new.png')]);
        Storage::disk('public')->assertMissing($first);
        $second = OfficeSetting::get('signature_path');

        $save(['remove_signature' => '1']);
        Storage::disk('public')->assertMissing($second);
        $this->assertSame('', OfficeSetting::get('signature_path'));
    }
}
