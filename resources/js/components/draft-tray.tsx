import { discardDraft, formatDraftAge, listDrafts, onDraftsChanged, type Draft } from '@/hooks/use-draft';
import { DOCUMENT_TYPES, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { FilePen, FileText, Trash2, UserPlus, X } from 'lucide-react';
import { useEffect, useState } from 'react';

function describe(draft: Draft) {
    const data = draft.data as { title?: string; name?: string; email?: string; data?: { template_name?: string } };

    if (draft.key === 'user') {
        return { icon: UserPlus, title: data.name || data.email || 'مستخدم جديد', kind: 'إضافة مستخدم', url: route('admin.users.create') };
    }

    const type = draft.key.replace('doc:', '');
    const kind = data.data?.template_name ?? DOCUMENT_TYPES.find((t) => t.value === type)?.label ?? 'مستند';
    const query = type.startsWith('template-') ? `template=${type.slice('template-'.length)}` : `type=${encodeURIComponent(type)}`;

    return { icon: FileText, title: data.title || 'بدون عنوان', kind, url: `${route('documents.create')}?${query}` };
}

export default function DraftTray() {
    const userId = usePage<SharedData>().props.auth.user.id;
    const [drafts, setDrafts] = useState(() => listDrafts(userId));
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const refresh = () => setDrafts(listDrafts(userId));
        refresh();
        return onDraftsChanged(refresh);
    }, [userId]);

    if (drafts.length === 0) return null;

    return (
        <div className="no-print fixed bottom-4 left-4 z-40 flex flex-col items-start gap-2">
            {open && (
                <section className="bg-card w-80 max-w-[calc(100vw-2rem)] rounded-2xl border p-3 shadow-xl">
                    <div className="mb-2 flex items-center justify-between px-1">
                        <h2 className="text-sm font-bold">مسودات غير محفوظة</h2>
                        <button type="button" onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground" title="إغلاق">
                            <X className="size-4" />
                        </button>
                    </div>
                    <ul className="max-h-72 space-y-1 overflow-y-auto">
                        {drafts.map((draft) => {
                            const item = describe(draft);
                            return (
                                <li key={draft.key} className="hover:bg-muted flex items-center gap-1 rounded-xl">
                                    <Link href={item.url} className="flex min-w-0 flex-1 items-center gap-3 p-2" onClick={() => setOpen(false)}>
                                        <item.icon className="text-gold-ink size-4 shrink-0" />
                                        <span className="min-w-0">
                                            <span className="block truncate text-[13px] font-semibold">{item.title}</span>
                                            <span className="text-muted-foreground block text-xs">{item.kind} · {formatDraftAge(draft.savedAt)}</span>
                                        </span>
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={() => confirm('حذف هذه المسودة؟') && discardDraft(userId, draft.key)}
                                        className="text-muted-foreground hover:text-destructive shrink-0 p-2.5"
                                        title="حذف المسودة"
                                    >
                                        <Trash2 className="size-4" />
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}

            <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                className="bg-brand text-brand-foreground relative flex h-12 items-center gap-2 rounded-full border border-white/10 px-5 text-xs font-bold shadow-lg"
            >
                <FilePen className="size-4" />
                المسودات
                <span className="bg-gold flex min-w-5 items-center justify-center rounded-full px-1 text-[11px] text-[#20302b]">{drafts.length}</span>
            </button>
        </div>
    );
}
