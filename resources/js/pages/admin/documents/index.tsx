import AppLayout from '@/layouts/app-layout';
import { type Document, type PaginatedData, type User, DOCUMENT_TYPES } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { AttachmentCell, NameCell, NoteCell, StatusBadge } from '@/components/document-cells';
import SearchBox from '@/components/search-box';
import AttachmentsDialog, { useAttachmentsDialog } from '@/components/attachments-dialog';
import { Eye, Printer, Trash2 } from 'lucide-react';
import { useState } from 'react';

interface Filters {
    type?: string;
    status?: string;
    user_id?: string;
    search?: string;
    from?: string;
    to?: string;
}

export default function AdminDocumentsIndex({
    documents,
    users,
    filters,
}: {
    documents: PaginatedData<Document & { user: User }>;
    users: User[];
    filters: Filters;
}) {
    const [f, setF] = useState<Filters>(filters);
    const [files, setFiles] = useAttachmentsDialog();

    function applyFilters(newF: Filters) {
        setF(newF);
        router.get(route('admin.documents.index'), { ...newF }, { preserveState: true, preserveScroll: true, replace: true });
    }

    function destroy(id: number) {
        if (confirm('حذف المستند؟')) {
            router.delete(route('admin.documents.destroy', id));
        }
    }

    const selectClass = "border rounded-lg px-3 py-1.5 text-sm bg-background";

    return (
        <AppLayout breadcrumbs={[
            { title: 'الإدارة', href: route('admin.dashboard') },
            { title: 'المستندات', href: '#' },
        ]}>
            <Head title="كل المستندات" />
            <div className="w-full p-4 md:p-6">
                <div className="flex items-center justify-between mb-6">
                    <h1 className="text-2xl font-bold text-primary">كل المستندات</h1>
                    <span className="text-muted-foreground text-sm">{documents.total} مستند</span>
                </div>

                {/* Search + Filters */}
                <div className="flex gap-3 mb-5 flex-wrap items-center">
                    <SearchBox initial={f.search ?? ''} onSearch={(value) => applyFilters({ ...f, search: value || undefined })} />
                    <select
                        className={selectClass}
                        value={f.type ?? ''}
                        onChange={e => applyFilters({ ...f, type: e.target.value || undefined })}
                    >
                        <option value="">كل الأنواع</option>
                        {DOCUMENT_TYPES.map(t => (
                            <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                    </select>
                    <select
                        className={selectClass}
                        value={f.status ?? ''}
                        onChange={e => applyFilters({ ...f, status: e.target.value || undefined })}
                    >
                        <option value="">كل الحالات</option>
                        <option value="draft">مسودة</option>
                        <option value="submitted">مُرسَل</option>
                    </select>
                    <select
                        className={selectClass}
                        value={f.user_id ?? ''}
                        onChange={e => applyFilters({ ...f, user_id: e.target.value || undefined })}
                    >
                        <option value="">كل المستخدمين</option>
                        {users.map(u => (
                            <option key={u.id} value={u.id}>{u.name}</option>
                        ))}
                    </select>
                    {(f.from || f.to) && (
                        <button
                            type="button"
                            className={selectClass}
                            onClick={() => applyFilters({ ...f, from: undefined, to: undefined })}
                        >
                            التاريخ: {f.from ?? '…'} ← {f.to ?? '…'} ✕
                        </button>
                    )}
                </div>

                <div className="bg-card overflow-x-auto rounded-2xl border shadow-sm">
                    <table className="w-full text-center text-sm [&_td]:align-middle [&_th]:text-center">
                        <thead className="bg-muted/40 border-b">
                            <tr>
                                <th className="p-4">المستند</th>
                                <th className="p-4">الاسم</th>
                                <th className="p-4">ملاحظة داخلية</th>
                                <th className="p-4 hidden md:table-cell">النوع</th>
                                <th className="p-4 hidden lg:table-cell">المستخدم</th>
                                <th className="p-4">المرفقات</th>
                                <th className="p-4">الحالة</th>
                                <th className="p-4 hidden md:table-cell">التاريخ</th>
                                <th className="p-4"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {documents.data.map((doc) => (
                                <tr key={doc.id} className="border-t hover:bg-muted/20 transition-colors">
                                    <td className="p-4">
                                        <div className="font-medium leading-tight">{doc.title}</div>
                                        {doc.doc_number && (
                                            <div className="text-xs text-muted-foreground font-mono mt-0.5">{doc.doc_number}</div>
                                        )}
                                    </td>
                                    <td className="p-4">
                                        <NameCell document={doc} />
                                    </td>
                                    <td className="p-4">
                                        <NoteCell document={doc} />
                                    </td>
                                    <td className="p-4 text-muted-foreground hidden md:table-cell">{doc.type_label}</td>
                                    <td className="p-4 text-muted-foreground hidden lg:table-cell">{doc.user?.name}</td>
                                    <td className="p-4">
                                        <AttachmentCell document={doc} onOpen={(file) => setFiles({ id: doc.id, file })} />
                                    </td>
                                    <td className="p-4">
                                        <StatusBadge status={doc.status} />
                                    </td>
                                    <td className="p-4 text-muted-foreground text-sm hidden md:table-cell">
                                        {new Date(doc.created_at).toLocaleDateString('ar-IQ')}
                                    </td>
                                    <td className="p-4">
                                        <div className="flex gap-1 justify-center">
                                            <Button title="معاينة" size="icon" variant="ghost" className="size-8" asChild>
                                                <Link href={route('documents.show', doc.id)}><Eye className="size-3.5" /></Link>
                                            </Button>
                                            <Button title="طباعة" size="icon" variant="ghost" className="size-8" asChild>
                                                <a href={route('documents.print', doc.id)} target="_blank"><Printer className="size-3.5" /></a>
                                            </Button>
                                            <Button title="حذف" size="icon" variant="ghost" className="size-8 text-destructive hover:text-destructive" onClick={() => destroy(doc.id)}>
                                                <Trash2 className="size-3.5" />
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {documents.data.length === 0 && (
                        <div className="text-center py-10 text-muted-foreground">لا توجد مستندات</div>
                    )}
                    {documents.last_page > 1 && (
                        <div className="p-4 border-t flex gap-1 justify-center">
                            {documents.links.map((link, i) => (
                                <Button key={i} size="sm" variant={link.active ? 'default' : 'outline'} disabled={!link.url}
                                    onClick={() => link.url && router.get(link.url)}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
            <AttachmentsDialog documents={documents.data} open={files} onClose={() => setFiles(null)} />
        </AppLayout>
    );
}
