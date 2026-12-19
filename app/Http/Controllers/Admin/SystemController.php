<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\DocumentLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Inertia\Inertia;
use Inertia\Response;

class SystemController extends Controller
{
    public function index(): Response
    {
        $logPath = storage_path('logs/laravel.log');
        $errorLines = [];

        if (file_exists($logPath)) {
            $lines = file($logPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
            $last = array_slice($lines, -300);
            foreach ($last as $line) {
                if (str_contains($line, '.ERROR') || str_contains($line, '.CRITICAL') || str_contains($line, '.ALERT')) {
                    $errorLines[] = $line;
                }
            }
            $errorLines = array_slice(array_reverse($errorLines), 0, 50);
        }

        return Inertia::render('admin/system', [
            'errorLines' => $errorLines,
        ]);
    }

    public function migrate(Request $request)
    {
        try {
            Artisan::call('migrate', ['--force' => true]);
            $output = Artisan::output();
            return back()->with('migrate_result', ['success' => true, 'output' => $output]);
        } catch (\Throwable $e) {
            return back()->with('migrate_result', ['success' => false, 'output' => $e->getMessage()]);
        }
    }

    public function clearErrorLog()
    {
        $logPath = storage_path('logs/laravel.log');

        if (file_exists($logPath)) {
            file_put_contents($logPath, '');
        }

        return back();
    }

    public function clearDocumentLogs()
    {
        DocumentLog::query()->delete();

        return back();
    }

    public function logs(): Response
    {
        $logs = DocumentLog::with(['document:id,title,type,doc_number,deleted_at', 'user:id,name'])
            ->latest('created_at')
            ->limit(200)
            ->get()
            ->map(fn($log) => [
                'id'           => $log->id,
                'action'       => $log->action,
                'action_label' => $log->action_label,
                'action_color' => $log->action_color,
                'meta'         => $log->meta,
                'created_at'   => $log->created_at?->format('Y-m-d H:i:s'),
                'document'     => $log->document ? [
                    'id'         => $log->document->id,
                    'title'      => $log->document->title,
                    'type'       => $log->document->type,
                    'doc_number' => $log->document->doc_number,
                    'deleted'    => $log->document->trashed(),
                ] : null,
                'user'         => $log->user ? ['id' => $log->user->id, 'name' => $log->user->name] : null,
            ]);

        return Inertia::render('admin/logs', ['logs' => $logs]);
    }
}
