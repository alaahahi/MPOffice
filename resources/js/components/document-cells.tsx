import { cn } from '@/lib/utils';
import { type Document, type DocumentAttachment } from '@/types';
import { FileText, Paperclip, Phone } from 'lucide-react';

/** A picture of the file itself for images, a red PDF tile for the rest. */
export function AttachmentThumb({ attachment, className }: { attachment: DocumentAttachment; className?: string }) {
    const isImage = attachment.mime_type.startsWith('image/');

    return (
        <span
            className={cn(
                'flex size-10 shrink-0 flex-col items-center justify-center overflow-hidden rounded-lg border',
                !isImage && 'border-red-200 bg-red-50 text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300',
                className,
            )}
        >
            {isImage ? (
                <img src={route('documents.attachments.show', attachment.id)} alt="" loading="lazy" className="size-full object-cover" />
            ) : (
                <>
                    <FileText className="size-4" />
                    <span className="text-[9px] leading-none font-bold">PDF</span>
                </>
            )}
        </span>
    );
}

/** The files at a glance, and the button that opens them in a pop-up to view or add to. */
export function AttachmentCell({ document: doc, onOpen }: { document: Document; onOpen: (file?: number) => void }) {
    const attachments = doc.attachments ?? [];

    return (
        <div className="flex items-center justify-center gap-1.5">
            {attachments.slice(0, 3).map((attachment) => (
                <button
                    key={attachment.id}
                    type="button"
                    onClick={() => onOpen(attachment.id)}
                    title={attachment.original_name}
                    className="transition-transform hover:scale-110"
                >
                    <AttachmentThumb attachment={attachment} />
                </button>
            ))}
            {attachments.length > 3 && <span className="text-muted-foreground text-xs">+{attachments.length - 3}</span>}
            <button
                type="button"
                onClick={() => onOpen()}
                title="إرفاق ملف"
                aria-label="إرفاق ملف"
                className="text-muted-foreground hover:border-primary hover:text-primary flex size-10 shrink-0 items-center justify-center rounded-lg border border-dashed transition-colors"
            >
                <Paperclip className="size-4" />
            </button>
        </div>
    );
}

/** The beneficiary: the internal name if one was typed, otherwise whoever the document names. */
export function NameCell({ document: doc }: { document: Document }) {
    const d = doc.data ?? {};
    const name = d.internal_name || d.requester_name || d.complainant_name || d.person_name || d.to_name;

    if (!name && !d.internal_phone) return <span className="text-muted-foreground">—</span>;

    return (
        <div>
            {name && <div className="font-medium">{name}</div>}
            {d.internal_phone && (
                <div className="text-muted-foreground mt-0.5 flex items-center justify-center gap-1 text-xs whitespace-nowrap">
                    <Phone className="size-3" />
                    <span dir="ltr">{d.internal_phone}</span>
                </div>
            )}
        </div>
    );
}

export function NoteCell({ document: doc }: { document: Document }) {
    const note = doc.data?.internal_note;
    if (!note) return <span className="text-muted-foreground">—</span>;

    return (
        <p
            title={note}
            className="mx-auto line-clamp-2 max-w-xs min-w-40 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs leading-relaxed text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
        >
            {note}
        </p>
    );
}

export function StatusBadge({ status }: { status: Document['status'] }) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap',
                status === 'submitted' ? 'bg-brand text-brand-foreground' : 'bg-gold-soft text-gold-ink',
            )}
        >
            <span className="size-1.5 rounded-full bg-current" />
            {status === 'submitted' ? 'مُرسَل' : 'مسودة'}
        </span>
    );
}
