<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Document;
use App\Models\DocumentLog;
use App\Models\OfficeSetting;
use App\Models\User;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    private const TYPES = ['كتاب_رسمي', 'طلب_مواطن', 'نموذج_شكوى', 'دعوة_اجتماع', 'كتاب_توصية', 'حضور_ومشاركة'];

    public function index(): Response
    {
        $start = now()->startOfMonth()->subMonths(11);
        $months = collect(range(0, 11))->map(fn ($i) => $start->copy()->addMonths($i)->format('Y-m'));

        $recent = Document::where('created_at', '>=', $start)->get(['id', 'type', 'status', 'created_at']);
        $logs = DocumentLog::where('created_at', '>=', $start)->get(['id', 'created_at']);

        $monthly = fn (Collection $rows) => $months
            ->map(fn ($month) => $rows->filter(fn ($row) => $row->created_at->format('Y-m') === $month)->count())
            ->values();

        $countsByType = Document::selectRaw('type, count(*) as total')->groupBy('type')->pluck('total', 'type');

        $latest = Document::with('user:id,name')->withCount('attachments')->latest()->first();

        return Inertia::render('admin/dashboard', [
            'stats' => [
                'total_documents' => Document::count(),
                'total_users'     => User::where('role', 'user')->count(),
                'draft_docs'      => Document::where('status', 'draft')->count(),
                'submitted_docs'  => Document::where('status', 'submitted')->count(),
            ],
            'months' => $months,
            'series' => [
                'all'       => $monthly($recent),
                'submitted' => $monthly($recent->where('status', 'submitted')),
                'drafts'    => $monthly($recent->where('status', 'draft')),
                'activity'  => $monthly($logs),
            ],
            'latest' => $latest,
            'drafts' => Document::with('user:id,name')->where('status', 'draft')->latest()->limit(4)->get(),
            'types'  => collect(self::TYPES)
                ->map(fn ($type) => [
                    'type'   => $type,
                    'label'  => Document::typeLabel($type),
                    'total'  => (int) ($countsByType[$type] ?? 0),
                    'series' => $monthly($recent->where('type', $type)),
                ])
                ->sortByDesc('total')
                ->take(4)
                ->values(),
            'activity' => DocumentLog::with(['document:id,title,type,doc_number,deleted_at', 'user:id,name'])
                ->latest('created_at')
                ->latest('id')
                ->limit(5)
                ->get()
                ->map(fn ($log) => [
                    'id'          => $log->id,
                    'action'      => $log->action,
                    'label'       => $log->action_label,
                    'at'          => $log->created_at?->toIso8601String(),
                    'user'        => $log->user?->name,
                    'title'       => $log->document?->title,
                    'doc_number'  => $log->document?->doc_number,
                    'document_id' => $log->document && ! $log->document->trashed() ? $log->document->id : null,
                ]),
            'users'    => User::orderBy('name')->get(['id', 'name']),
            'settings' => OfficeSetting::all_settings(),
        ]);
    }
}
