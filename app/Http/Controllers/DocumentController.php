<?php

namespace App\Http\Controllers;

use App\Models\Document;
use App\Models\DocumentTemplate;
use App\Models\OfficeSetting;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DocumentController extends Controller
{
    private const TYPES = [
        'كتاب_رسمي',
        'طلب_مواطن',
        'نموذج_شكوى',
        'دعوة_اجتماع',
        'كتاب_توصية',
        'حضور_ومشاركة',
    ];

    public function index(Request $request): Response
    {
        $documents = auth()->user()
            ->documents()
            ->with('attachments:id,document_id,original_name,mime_type,size')
            ->search($request->input('search'))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('documents/index', [
            'documents' => $documents,
            'search'    => (string) $request->input('search'),
        ]);
    }

    public function create(Request $request): Response
    {
        return Inertia::render('documents/create', [
            'settings'      => OfficeSetting::all_settings(),
            'copyPresets'   => OfficeSetting::getCopyPresets(),
            'nextDocNumber' => Document::nextDocNumber(),
            'templates'     => DocumentTemplate::orderBy('name')->get(),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'type'       => 'required|in:' . implode(',', self::TYPES),
            'title'      => 'required|string|max:255',
            'data'       => 'present|array', // empty is fine: a draft may have only its title
            'status'     => 'required|in:draft,submitted',
            'doc_number' => 'nullable|string|max:50',
        ]);

        // Automatic unless the number was typed or cleared by the writer. A cleared one stays blank
        // on the paper, but still uses up its place so the next document gets a new number.
        $automatic = $request->boolean('auto_number') || ! $request->has('doc_number');
        if ($automatic) {
            $validated['doc_number'] = Document::takeDocNumber();
        } elseif (blank($validated['doc_number'] ?? null)) {
            Document::takeDocNumber();
            $validated['doc_number'] = null;
        }

        $document = auth()->user()->documents()->create($validated);

        // Auto-save copy presets
        if (!empty($validated['data']['copies'])) {
            $lines = array_map('trim', explode("\n", $validated['data']['copies']));
            OfficeSetting::mergeCopyPresets(array_filter($lines));
        }

        return redirect()->route('documents.show', $document)
            ->with('success', 'تم حفظ المستند بنجاح');
    }

    public function show(Document $document): Response
    {
        $this->authorize('view', $document);
        abort_if($document->trashed() && ! auth()->user()->isAdmin(), 404);

        return Inertia::render('documents/show', [
            'document' => $document->load(['user:id,name', 'attachments']),
            'settings' => OfficeSetting::all_settings(),
        ]);
    }

    public function edit(Document $document): Response
    {
        $this->authorize('update', $document);

        return Inertia::render('documents/edit', [
            'document'    => $document->load('attachments'),
            'settings'    => OfficeSetting::all_settings(),
            'copyPresets' => OfficeSetting::getCopyPresets(),
        ]);
    }

    public function update(Request $request, Document $document)
    {
        $this->authorize('update', $document);

        $validated = $request->validate([
            'title'      => 'required|string|max:255',
            'data'       => 'present|array', // empty is fine: a draft may have only its title
            'status'     => 'required|in:draft,submitted',
            'doc_number' => 'nullable|string|max:50',
        ]);

        // Clearing the number leaves it blank and the old one is not handed out again. Typing a
        // different one is a correction, so a mistyped number does not push the count forward.
        if (blank($validated['doc_number'] ?? null)) {
            Document::keepNumberUsed($document->doc_number);
        }

        // Auto-save copy presets
        if (!empty($validated['data']['copies'])) {
            $lines = array_map('trim', explode("\n", $validated['data']['copies']));
            OfficeSetting::mergeCopyPresets(array_filter($lines));
        }

        $document->update($validated);

        return redirect()->route('documents.show', $document)
            ->with('success', 'تم تحديث المستند');
    }

    public function destroy(Document $document)
    {
        $this->authorize('delete', $document);
        $document->delete();

        return redirect()->route('documents.index')
            ->with('success', 'تم حذف المستند');
    }

    /** Where the printed code leads: the letter, for someone signed in to the office system. */
    public function scan(string $token)
    {
        $document = Document::withTrashed()->where('qr_token', $token)->firstOrFail();
        $this->authorize('view', $document);

        return redirect()->route('documents.show', $document);
    }

    public function print(Request $request, Document $document): Response
    {
        $this->authorize('view', $document);

        return Inertia::render('documents/print', [
            'document'       => $document,
            'settings'       => OfficeSetting::all_settings(),
            'printMarginTop' => (int) OfficeSetting::get('print_margin_top', '55'),
            // The complete letter, letterhead included, to keep on the computer.
            'fullCopy'       => $request->boolean('copy'),
        ]);
    }
}
