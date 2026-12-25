import AppLayout from '@/layouts/app-layout';
import { type Document, type PaginatedData } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { Plus, Eye, Pencil, Trash2, Printer, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AttachmentCell, NameCell, NoteCell, StatusBadge } from '@/components/document-cells';
import SearchBox from '@/components/search-box';
import AttachmentsDialog, { useAttachmentsDialog } from '@/components/attachments-dialog';

export default function DocumentsIndex({ documents, search = '' }: { documents: PaginatedData<Document>; search?: string }) {
    const [files, setFiles] = useAttachmentsDialog();

    function find(value: string) {
        router.get(route('documents.index'), value ? { search: value } : {}, { preserveState: true, preserveScroll: true, replace: true });
    }

    function destroy(id: number) {
        if (confirm('هل تريد حذف هذا المستند؟')) {
            router.delete(route('documents.destroy', id));
        }
    }

    return (
        <AppLayout breadcrumbs={[{ title: 'مستنداتي', href: route('documents.index') }]}>
            <Head title="مستنداتي" />

            <div className="w-full p-4 md:p-6">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-primary">مستنداتي</h1>
                        <p className="text-muted-foreground text-sm mt-1">إجمالي {documents.total} مستند</p>
                    </div>
                    <Button asChild>
                        <Link href={route('documents.create')}>
                            <Plus className="size-4 me-2" />
                            مستند جديد
                        </Link>
                    </Button>
                </div>

                <div className="mb-5 flex">
                    <SearchBox initial={search} onSearch={find} />
                </div>

                {documents.data.length === 0 && search ? (
                    <div className="text-muted-foreground py-16 text-center">لا توجد نتائج لـ «{search}»</div>
                ) : documents.data.length === 0 ? (
                    <div className="text-center py-16 text-muted-foreground">
                        <FileText className="size-12 mx-auto mb-4 opacity-30" />
                        <p className="text-lg">لا توجد مستندات بعد</p>
                        <p className="text-sm mt-1">ابدأ بإنشاء مستندك الأول</p>
                        <Button asChild className="mt-4">
                            <Link href={route('documents.create')}>إنشاء مستند</Link>
                        </Button>
                    </div>
                ) : (
                    <div className="bg-card overflow-x-auto rounded-2xl border shadow-sm">
                        <table className="w-full text-center text-sm [&_td]:align-middle [&_th]:text-center">
                            <thead className="bg-muted/50 border-b">
                                <tr>
                                    <th className="p-4 font-semibold">العنوان</th>
                                    <th className="p-4 font-semibold">الاسم</th>
                                    <th className="p-4 font-semibold">ملاحظة داخلية</th>
                                    <th className="p-4 font-semibold">النوع</th>
                                    <th className="p-4 font-semibold">العدد</th>
                                    <th className="p-4 font-semibold">المرفقات</th>
                                    <th className="p-4 font-semibold">الحالة</th>
                                    <th className="p-4 font-semibold">التاريخ</th>
                                    <th className="p-4"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {documents.data.map((doc) => (
                                    <tr key={doc.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                                        <td className="p-4 font-medium">{doc.title}</td>
                                        <td className="p-4">
                                            <NameCell document={doc} />
                                        </td>
                                        <td className="p-4">
                                            <NoteCell document={doc} />
                                        </td>
                                        <td className="p-4 text-muted-foreground">{doc.type_label}</td>
                                        <td className="p-4 text-muted-foreground">{doc.doc_number || '—'}</td>
                                        <td className="p-4">
                                            <AttachmentCell document={doc} onOpen={(file) => setFiles({ id: doc.id, file })} />
                                        </td>
                                        <td className="p-4">
                                            <StatusBadge status={doc.status} />
                                        </td>
                                        <td className="p-4 text-muted-foreground">
                                            {new Date(doc.created_at).toLocaleDateString('ar-IQ')}
                                        </td>
                                        <td className="p-4">
                                            <div className="flex items-center gap-1 justify-center">
                                                <Button size="icon" variant="ghost" asChild title="معاينة">
                                                    <Link href={route('documents.show', doc.id)}>
                                                        <Eye className="size-4" />
                                                    </Link>
                                                </Button>
                                                <Button size="icon" variant="ghost" asChild title="طباعة">
                                                    <a href={route('documents.print', doc.id)} target="_blank">
                                                        <Printer className="size-4" />
                                                    </a>
                                                </Button>
                                                <Button size="icon" variant="ghost" asChild title="تعديل">
                                                    <Link href={route('documents.edit', doc.id)}>
                                                        <Pencil className="size-4" />
                                                    </Link>
                                                </Button>
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="text-destructive hover:text-destructive"
                                                    onClick={() => destroy(doc.id)}
                                                    title="حذف"
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {documents.last_page > 1 && (
                            <div className="p-4 border-t flex gap-1 justify-center">
                                {documents.links.map((link, i) => (
                                    <Button
                                        key={i}
                                        size="sm"
                                        variant={link.active ? 'default' : 'outline'}
                                        disabled={!link.url}
                                        onClick={() => link.url && router.get(link.url)}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
            <AttachmentsDialog documents={documents.data} open={files} onClose={() => setFiles(null)} />
        </AppLayout>
    );
}
