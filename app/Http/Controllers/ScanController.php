<?php

namespace App\Http\Controllers;

use App\Models\Scan;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ScanController extends Controller
{
    public function index(Request $request): Response
    {
        $search = (string) $request->input('search');

        $scans = Scan::with('user:id,name')
            // The office admin sees the whole archive, an employee their own uploads.
            ->when(! $request->user()->isAdmin(), fn ($query) => $query->where('user_id', $request->user()->id))
            ->when(filled($search), fn ($query) => $query->where(fn ($sub) => $sub
                ->where('title', 'like', "%{$search}%")
                ->orWhere('note', 'like', "%{$search}%")
                ->orWhere('original_name', 'like', "%{$search}%")))
            ->latest()
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('scans/index', ['scans' => $scans, 'search' => $search]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'files'   => ['required', 'array', 'max:10'],
            'files.*' => ['file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:20480'],
            'title'   => ['nullable', 'string', 'max:255'],
            'note'    => ['nullable', 'string', 'max:500'],
        ], [
            'files.required' => 'اختر ملفاً واحداً على الأقل.',
            'files.max'      => 'يمكن رفع 10 ملفات في المرة الواحدة.',
            'files.*.mimes'  => 'يُسمح فقط بملفات PDF والصور.',
            'files.*.max'    => 'الحد الأقصى لحجم الملف 20 ميغابايت.',
        ]);

        foreach ($data['files'] as $file) {
            Scan::create([
                'user_id'       => $request->user()->id,
                'title'         => ($data['title'] ?? null) ?: pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME),
                'note'          => $data['note'] ?? null,
                'original_name' => $file->getClientOriginalName(),
                'mime_type'     => $file->getMimeType(),
                'size'          => $file->getSize(),
                'path'          => $file->store('scans', 'local'),
            ]);
        }

        return back()->with('success', 'تم رفع الملفات');
    }

    public function show(Request $request, Scan $scan)
    {
        $this->allow($request, $scan);
        abort_unless(Storage::disk('local')->exists($scan->path), 404);

        if ($request->boolean('download')) {
            return Storage::disk('local')->download($scan->path, $scan->original_name);
        }

        return Storage::disk('local')->response($scan->path, $scan->original_name, ['Content-Type' => $scan->mime_type]);
    }

    public function destroy(Request $request, Scan $scan)
    {
        $this->allow($request, $scan);

        Storage::disk('local')->delete($scan->path);
        $scan->delete();

        return back()->with('success', 'تم حذف الملف');
    }

    private function allow(Request $request, Scan $scan): void
    {
        abort_unless($request->user()->isAdmin() || $scan->user_id === $request->user()->id, 403);
    }
}
