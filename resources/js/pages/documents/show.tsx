import AppLayout from '@/layouts/app-layout';
import { type Document, type OfficeSetting } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import DocumentPreview from '@/components/document-preview';
import AttachmentManager from '@/components/attachment-manager';
import { Pencil, Printer, ArrowRight, Lock, Phone, MessageSquare, Hash, Download } from 'lucide-react';

export default function DocumentShow({ document: doc, settings }: { document: Document; settings: OfficeSetting }) {
    return (
        <AppLayout breadcrumbs={[
            { title: 'مستنداتي', href: route('documents.index') },
            { title: doc.title, href: '#' },
        ]}>
            <Head title={doc.title} />
            <div className="mx-auto w-full max-w-4xl p-4 md:p-6">
                {/* Actions bar */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="icon" asChild>
                            <Link href={route('documents.index')}>
                                <ArrowRight className="size-4" />
                            </Link>
                        </Button>
                        <div>
                            <h1 className="text-xl font-bold">{doc.title}</h1>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                                <span className="text-muted-foreground text-sm">{doc.type_label}</span>
                                {doc.doc_number && (
                                    <span className="inline-flex items-center gap-1 text-xs font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded">
                                        <Hash className="size-3" />{doc.doc_number}
                                    </span>
                                )}
                                <Badge variant={doc.status === 'submitted' ? 'default' : 'secondary'}>
                                    {doc.status === 'submitted' ? 'مُرسَل' : 'مسودة'}
                                </Badge>
                            </div>
                        </div>
                    </div>
                    {!doc.deleted_at && (
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link href={route('documents.edit', doc.id)}>
                                    <Pencil className="size-3.5 me-1.5" /> تعديل
                                </Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                                <a href={`${route('documents.print', doc.id)}?copy=1`} target="_blank">
                                    <Download className="size-3.5 me-1.5" /> حفظ PDF
                                </a>
                            </Button>
                            <Button size="sm" asChild>
                                <a href={route('documents.print', doc.id)} target="_blank">
                                    <Printer className="size-3.5 me-1.5" /> طباعة
                                </a>
                            </Button>
                        </div>
                    )}
                </div>

                {doc.deleted_at && (
                    <div role="alert" className="border-destructive/40 bg-destructive/10 mb-5 rounded-xl border px-4 py-3 text-sm font-semibold">
                        هذا المستند محذوف، وهو معروض للاطلاع فقط.
                    </div>
                )}

                {/* Internal admin fields — if any */}
                {(doc.data?.internal_name || doc.data?.internal_phone || doc.data?.internal_note) && (
                    <div className="mb-5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4">
                        <div className="flex items-center gap-2 mb-3 text-xs font-semibold text-amber-700 dark:text-amber-400">
                            <Lock className="size-3.5" />
                            معلومات إدارية — لا تظهر في الطباعة
                        </div>
                        <div className="flex flex-wrap gap-4 text-sm">
                            {doc.data?.internal_name && (
                                <div className="font-semibold text-amber-800 dark:text-amber-300">{doc.data.internal_name}</div>
                            )}
                            {doc.data?.internal_phone && (
                                <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
                                    <Phone className="size-4 opacity-60" />
                                    <span>{doc.data.internal_phone}</span>
                                </div>
                            )}
                            {doc.data?.internal_note && (
                                <div className="flex items-start gap-2 text-amber-800 dark:text-amber-300">
                                    <MessageSquare className="size-4 opacity-60 mt-0.5 shrink-0" />
                                    <span>{doc.data.internal_note}</span>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Document preview */}
                <div className="bg-white shadow-lg rounded-xl border p-4 md:p-10 print:shadow-none print:rounded-none">
                    <DocumentPreview document={doc} settings={settings} />
                </div>

                {/* Attachments */}
                <div className="mt-6 rounded-xl border p-5">
                    <AttachmentManager
                        documentId={doc.id}
                        attachments={doc.attachments ?? []}
                        readOnly={!!doc.deleted_at}
                    />
                </div>
            </div>
        </AppLayout>
    );
}
