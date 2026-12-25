<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Document;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DocumentController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Document::with(['user:id,name', 'attachments:id,document_id,original_name,mime_type,size'])
            ->latest();

        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }

        if ($request->filled('user_id')) {
            $query->where('user_id', $request->user_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('from')) {
            $query->whereDate('created_at', '>=', $request->date('from'));
        }

        if ($request->filled('to')) {
            $query->whereDate('created_at', '<=', $request->date('to'));
        }

        $query->search($request->input('search'));

        $documents = $query->paginate(20)->withQueryString();
        $users = User::select('id', 'name')->orderBy('name')->get();

        return Inertia::render('admin/documents/index', [
            'documents' => $documents,
            'users'     => $users,
            'filters'   => $request->only(['type', 'user_id', 'status', 'search', 'from', 'to']),
        ]);
    }

    public function destroy(Document $document)
    {
        $document->delete();

        return back()->with('success', 'تم حذف المستند');
    }
}
