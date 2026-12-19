<?php

namespace App\Observers;

use App\Models\Document;
use App\Models\DocumentLog;

class DocumentObserver
{
    public function created(Document $document): void
    {
        DocumentLog::create([
            'document_id' => $document->id,
            'user_id'     => auth()->id(),
            'action'      => 'created',
            'meta'        => ['type' => $document->type, 'title' => $document->title],
        ]);
    }

    public function updated(Document $document): void
    {
        $dirty = array_keys($document->getDirty());
        if (empty($dirty)) return;

        $action = in_array('status', $dirty) && $document->status === 'submitted' ? 'submitted' : 'updated';

        DocumentLog::create([
            'document_id' => $document->id,
            'user_id'     => auth()->id(),
            'action'      => $action,
            'meta'        => ['changed' => $dirty],
        ]);
    }

    public function deleted(Document $document): void
    {
        DocumentLog::create([
            'document_id' => $document->id,
            'user_id'     => auth()->id(),
            'action'      => 'deleted',
        ]);
    }

    public function restored(Document $document): void
    {
        DocumentLog::create([
            'document_id' => $document->id,
            'user_id'     => auth()->id(),
            'action'      => 'restored',
        ]);
    }

    public function forceDeleted(Document $document): void
    {
        // Logs already cascaded; nothing else needed.
    }
}
