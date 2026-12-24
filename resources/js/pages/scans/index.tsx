import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type PaginatedData, type SharedData } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Download, FileText, ScanLine, Search, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';

interface Scan {
    id: number;
    title: string;
    note: string | null;
    original_name: string;
    mime_type: string;
    size: number;
    created_at: string;
    user: { id: number; name: string } | null;
}

const formatSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

export default function Scans({ scans, search }: { scans: PaginatedData<Scan>; search: string }) {
    const { auth } = usePage<SharedData>().props;
    const { data, setData, post, errors, processing, progress, reset } = useForm<{ files: File[]; title: string; note: string }>({
        files: [],
        title: '',
        note: '',
    });
    const input = useRef<HTMLInputElement>(null);
    const [query, setQuery] = useState(search);
    const fileError = errors.files ?? Object.entries(errors).find(([key]) => key.startsWith('files.'))?.[1];

    function submit(e: React.FormEvent) {
        e.preventDefault();
        post(route('scans.store'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                reset();
                if (input.current) input.current.value = '';
            },
        });
    }

    function find(e: React.FormEvent) {
        e.preventDefault();
        router.get(route('scans.index'), query ? { search: query } : {}, { preserveState: true });
    }

    function remove(scan: Scan) {
        if (!confirm(`حذف «${scan.title}» من الأرشيف؟`)) return;
        router.delete(route('scans.destroy', scan.id), { preserveScroll: true });
    }

    return (
        <AppLayout breadcrumbs={[{ title: 'السكانر', href: '#' }]}>
            <Head title="السكانر" />
            <div className="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-6">
                <div>
                    <h1 className="text-primary flex items-center gap-2 text-2xl font-bold">
                        <ScanLine className="size-6" /> السكانر
                    </h1>
                    <p className="text-muted-foreground text-sm">احفظ الكتب والأوراق الممسوحة ضوئياً، صور أو PDF</p>
                </div>

                <form onSubmit={submit} className="bg-card grid gap-4 rounded-xl border p-5 md:grid-cols-2">
                    <div className="space-y-1.5 md:col-span-2">
                        <Label htmlFor="scan-files">إرفاق ملف *</Label>
                        <Input
                            id="scan-files"
                            ref={input}
                            type="file"
                            multiple
                            accept=".pdf,.jpg,.jpeg,.png,.webp"
                            onChange={(e) => setData('files', Array.from(e.target.files ?? []))}
                        />
                        <p className="text-muted-foreground text-xs">حتى 10 ملفات في المرة، كل ملف حتى 20 MB</p>
                        {fileError && <p className="text-destructive text-xs">{fileError}</p>}
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="scan-title">العنوان</Label>
                        <Input id="scan-title" value={data.title} onChange={(e) => setData('title', e.target.value)} placeholder="اسم الملف إن تُرك فارغاً" />
                        {errors.title && <p className="text-destructive text-xs">{errors.title}</p>}
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="scan-note">ملاحظة</Label>
                        <Input id="scan-note" value={data.note} onChange={(e) => setData('note', e.target.value)} />
                        {errors.note && <p className="text-destructive text-xs">{errors.note}</p>}
                    </div>
                    <div className="md:col-span-2">
                        <Button type="submit" disabled={processing || !data.files.length}>
                            <Upload className="me-2 size-4" />
                            {processing ? `جاري الرفع ${progress?.percentage ?? 0}%` : 'رفع'}
                        </Button>
                    </div>
                </form>

                <form onSubmit={find} className="flex gap-2">
                    <Input aria-label="بحث في السكانر" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث بالعنوان أو الملاحظة" />
                    <Button type="submit" variant="outline">
                        <Search className="me-2 size-4" /> بحث
                    </Button>
                </form>

                {scans.data.length === 0 ? (
                    <p className="text-muted-foreground rounded-xl border border-dashed py-12 text-center">لا توجد ملفات</p>
                ) : (
                    <ul className="bg-card divide-y rounded-xl border">
                        {scans.data.map((scan) => (
                            <li key={scan.id} className="flex items-center gap-3 p-3">
                                <a
                                    href={route('scans.show', scan.id)}
                                    target="_blank"
                                    title="فتح"
                                    className="bg-muted flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border"
                                >
                                    {scan.mime_type.startsWith('image/') ? (
                                        <img src={route('scans.show', scan.id)} alt="" loading="lazy" className="size-full object-cover" />
                                    ) : (
                                        <FileText className="text-destructive size-7" />
                                    )}
                                </a>
                                <div className="min-w-0 flex-1">
                                    <a href={route('scans.show', scan.id)} target="_blank" className="hover:text-primary block truncate font-semibold">
                                        {scan.title}
                                    </a>
                                    {scan.note && <p className="truncate text-sm">{scan.note}</p>}
                                    <p className="text-muted-foreground text-xs">
                                        {new Date(scan.created_at).toLocaleDateString('ar-IQ')} · {formatSize(scan.size)}
                                        {auth.user.role === 'admin' && scan.user && ` · ${scan.user.name}`}
                                    </p>
                                </div>
                                <Button title="تنزيل" size="icon" variant="ghost" asChild>
                                    <a href={`${route('scans.show', scan.id)}?download=1`}>
                                        <Download className="size-4" />
                                    </a>
                                </Button>
                                <Button title="حذف" size="icon" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => remove(scan)}>
                                    <Trash2 className="size-4" />
                                </Button>
                            </li>
                        ))}
                    </ul>
                )}

                {scans.last_page > 1 && (
                    <div className="flex justify-center gap-1">
                        {scans.links.map((link, i) => (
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
        </AppLayout>
    );
}
