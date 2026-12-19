<?php

namespace App\Http\Middleware;

use App\Models\Document;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $request->user(),
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'migrate_result' => fn () => $request->session()->get('migrate_result'),
            ],
            'sidebar' => fn () => $request->user() ? $this->sidebar($request->user()) : null,
        ];
    }

    private function sidebar(User $user): array
    {
        $documents = fn () => Document::query()->when(! $user->isAdmin(), fn ($q) => $q->where('user_id', $user->id));
        $total = $documents()->count();

        return [
            'drafts' => $documents()->where('status', 'draft')->count(),
            'submitted_pct' => $total ? (int) round($documents()->where('status', 'submitted')->count() / $total * 100) : 0,
            'team' => $user->isAdmin() ? User::orderBy('id')->limit(3)->pluck('name') : [],
        ];
    }
}
