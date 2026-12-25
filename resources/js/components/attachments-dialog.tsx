import AttachmentManager from '@/components/attachment-manager';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { type Document } from '@/types';
import { useState } from 'react';

/** Which document's files are open, and the file to show first. */
export type OpenFiles = { id: number; file?: number } | null;

export function useAttachmentsDialog() {
    return useState<OpenFiles>(null);
}

/** A document's files in a pop-up: attach a picture or PDF and see it, without leaving the list. */
export default function AttachmentsDialog({ documents, open, onClose }: { documents: Document[]; open: OpenFiles; onClose: () => void }) {
    // Looked up each time, so that the list follows uploads and deletions.
    const doc = documents.find((d) => d.id === open?.id);

    return (
        <Dialog open={!!doc} onOpenChange={(next) => !next && onClose()}>
            {doc && (
                <DialogContent className="max-h-[92vh] w-[95vw] overflow-y-auto sm:max-w-3xl">
                    <DialogHeader>
                        <DialogTitle className="pe-6 text-start text-base">مرفقات: {doc.title}</DialogTitle>
                    </DialogHeader>
                    <AttachmentManager documentId={doc.id} attachments={doc.attachments ?? []} inlinePreview initialFile={open?.file} />
                </DialogContent>
            )}
        </Dialog>
    );
}
