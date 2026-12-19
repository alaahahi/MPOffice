<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MonitorPageTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_an_admin_can_open_the_monitor_page(): void
    {
        $this->get('/monitor/dashboard')->assertRedirect(route('login'));

        $this->actingAs(User::factory()->create(['role' => 'user']))
            ->get('/monitor/dashboard')->assertForbidden();

        $this->actingAs(User::factory()->create(['role' => 'admin']))
            ->get('/monitor/dashboard')->assertOk();
    }
}
