<?php

namespace App\Http\Controllers;

use App\Models\Document;
use App\Models\DocumentAttachment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DocumentAttachmentController extends Controller
{
    public function store(Request $request, Document $document)
    {
        $this->authorize('update', $document);

        $request->validate([
            'file' => 'required|file|mimes:pdf,jpg,jpeg,png,gif,webp|max:20480',
        ], [
            'file.mimes' => 'يُسمح فقط بملفات PDF والصور',
            'file.max'   => 'الحد الأقصى لحجم الملف 20 ميغابايت',
        ]);

        $file = $request->file('file');
        $path = $file->store("attachments/{$document->id}", 'local');

        $document->attachments()->create([
            'original_name' => $file->getClientOriginalName(),
            'path'          => $path,
            'mime_type'     => $file->getMimeType(),
            'size'          => $file->getSize(),
        ]);

        return back()->with('success', 'تم رفع الملف بنجاح');
    }

    public function destroy(DocumentAttachment $attachment)
    {
        $this->authorize('update', $attachment->document);

        Storage::disk('local')->delete($attachment->path);
        $attachment->delete();

        return back()->with('success', 'تم حذف الملف');
    }

    public function show(DocumentAttachment $attachment): StreamedResponse
    {
        $document = $attachment->document()->withTrashed()->firstOrFail();
        $this->authorize('view', $document);
        abort_if($document->trashed() && ! auth()->user()->isAdmin(), 404);

        abort_unless(Storage::disk('local')->exists($attachment->path), 404);

        return Storage::disk('local')->response(
            $attachment->path,
            $attachment->original_name,
            ['Content-Type' => $attachment->mime_type, 'Content-Disposition' => 'inline']
        );
    }
}
