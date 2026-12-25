import { useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Paperclip, Eye, Trash2, Upload, FileText, Image } from 'lucide-react';
import { AttachmentThumb } from '@/components/document-cells';
import { type DocumentAttachment } from '@/types';

interface Props {
    documentId: number;
    attachments: DocumentAttachment[];
    /** Look only: no adding or removing. */
    readOnly?: boolean;
    /** Show the chosen file under the list, for use inside a pop-up. */
    inlinePreview?: boolean;
    initialFile?: number;
}

function formatSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function AttachmentIcon({ mimeType }: { mimeType: string }) {
    if (mimeType.startsWith('image/')) return <Image className="size-5 text-blue-500" />;
    return <FileText className="size-5 text-red-500" />;
}

export default function AttachmentManager({ documentId, attachments, readOnly = false, inlinePreview = false, initialFile }: Props) {
    const [preview, setPreview] = useState<DocumentAttachment | null>(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');
    const [chosen, setChosen] = useState<number | null>(initialFile ?? null);
    const fileRef = useRef<HTMLInputElement>(null);
    // The newest file unless another was picked.
    const shown = inlinePreview ? (attachments.find((att) => att.id === chosen) ?? attachments[attachments.length - 1]) : undefined;

    function upload(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        setError('');
        const form = new FormData();
        form.append('file', file);
        router.post(route('documents.attachments.store', documentId), form, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => setChosen(null),
            onError: (errors) => setError(errors.file ?? ''),
            onFinish: () => {
                setUploading(false);
                if (fileRef.current) fileRef.current.value = '';
            },
        });
    }

    function remove(id: number) {
        if (!confirm('حذف هذا الملف؟')) return;
        router.delete(route('documents.attachments.destroy', id), { preserveScroll: true });
    }

    function previewUrl(att: DocumentAttachment) {
        return route('documents.attachments.show', att.id);
    }

    return (
        <div>
            <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-sm flex items-center gap-2 text-muted-foreground">
                    <Paperclip className="size-4" />
                    المرفقات
                    {attachments.length > 0 && (
                        <span className="bg-primary/10 text-primary text-xs px-1.5 py-0.5 rounded-full">
                            {attachments.length}
                        </span>
                    )}
                </h3>
                {!readOnly && (
                    <div>
                        <input
                            ref={fileRef}
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,.gif,.webp"
                            className="hidden"
                            onChange={upload}
                        />
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={uploading}
                            onClick={() => fileRef.current?.click()}
                        >
                            <Upload className="size-3.5 me-1.5" />
                            {uploading ? 'جاري الرفع...' : 'إضافة ملف'}
                        </Button>
                    </div>
                )}
            </div>

            {error && (
                <p role="alert" className="text-destructive mb-2 text-sm">
                    {error}
                </p>
            )}

            {attachments.length === 0 && readOnly ? (
                <p className="text-muted-foreground py-2 text-center text-sm">لا توجد مرفقات</p>
            ) : attachments.length === 0 ? (
                <div
                    className="text-center py-6 text-muted-foreground text-sm border-2 border-dashed rounded-xl cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-colors"
                    onClick={() => fileRef.current?.click()}
                >
                    <Paperclip className="size-6 mx-auto mb-2 opacity-30" />
                    <p>لا توجد مرفقات</p>
                    <p className="text-xs mt-1">اضغط لرفع PDF أو صورة (حتى 20 MB)</p>
                </div>
            ) : (
                <div className="space-y-2">
                    {attachments.map((att) => (
                        <div
                            key={att.id}
                            className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors"
                        >
                            <AttachmentThumb attachment={att} className="size-14" />
                            <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm truncate">{att.original_name}</p>
                                <p className="text-xs text-muted-foreground">{formatSize(att.size)}</p>
                            </div>
                            <Button size="icon" variant="ghost" className="size-8" onClick={() => (inlinePreview ? setChosen(att.id) : setPreview(att))} title="معاينة">
                                <Eye className="size-4" />
                            </Button>
                            {!readOnly && (
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    className="size-8 text-destructive hover:text-destructive"
                                    onClick={() => remove(att.id)}
                                >
                                    <Trash2 className="size-4" />
                                </Button>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {shown && (
                <div className="bg-muted/20 mt-4 overflow-hidden rounded-lg border" data-testid="attachment-preview">
                    {shown.mime_type.startsWith('image/') ? (
                        <img src={previewUrl(shown)} alt={shown.original_name} className="mx-auto max-h-[55vh] w-full object-contain p-2" />
                    ) : (
                        <iframe src={previewUrl(shown)} title={shown.original_name} className="h-[55vh] w-full border-0" />
                    )}
                </div>
            )}

            {/* Wide Preview Modal */}
            <Dialog open={!!preview} onOpenChange={() => setPreview(null)}>
                <DialogContent className="max-w-5xl w-[95vw] h-[90vh] flex flex-col p-0 gap-0">
                    <DialogHeader className="px-5 py-3 border-b shrink-0">
                        <DialogTitle className="flex items-center gap-2 text-sm font-medium">
                            {preview && <AttachmentIcon mimeType={preview.mime_type} />}
                            {preview?.original_name}
                            {preview && (
                                <span className="text-muted-foreground font-normal text-xs">
                                    — {formatSize(preview.size)}
                                </span>
                            )}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="flex-1 overflow-hidden">
                        {preview && (
                            preview.mime_type.startsWith('image/') ? (
                                <img
                                    src={previewUrl(preview)}
                                    alt={preview.original_name}
                                    className="w-full h-full object-contain p-4 bg-muted/20"
                                />
                            ) : (
                                <iframe
                                    src={previewUrl(preview)}
                                    className="w-full h-full border-0"
                                    title={preview.original_name}
                                />
                            )
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
