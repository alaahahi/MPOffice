import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { ScrollText, User, FileText, Hash, Trash2 } from 'lucide-react';

interface LogEntry {
    id: number;
    action: string;
    action_label: string;
    action_color: string;
    meta: Record<string, unknown> | null;
    created_at: string;
    document: { id: number; title: string; type: string; doc_number?: string; deleted: boolean } | null;
    user: { id: number; name: string } | null;
}

const colorMap: Record<string, string> = {
    green:  'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
    blue:   'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
    red:    'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
    purple: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
    teal:   'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300',
    gray:   'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
};

export default function AdminLogs({ logs }: { logs: LogEntry[] }) {
    function clearLogs() {
        if (!confirm('تفريغ سجل المستندات؟ لا يمكن استرجاعه. المستندات نفسها لا تُحذف.')) return;
        router.delete(route('admin.logs.clear'));
    }

    return (
        <AppLayout breadcrumbs={[
            { title: 'لوحة الإدارة', href: route('admin.dashboard') },
            { title: 'سجل المستندات', href: '#' },
        ]}>
            <Head title="سجل المستندات" />
            <div className="mx-auto w-full max-w-5xl space-y-4 p-4 md:p-6">
                <div className="flex items-center gap-3">
                    <div className="bg-primary/10 text-primary rounded-lg p-2">
                        <ScrollText className="size-5" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold">سجل المستندات</h1>
                        <p className="text-sm text-muted-foreground">آخر 200 عملية على المستندات</p>
                    </div>
                    {logs.length > 0 && (
                        <Button variant="outline" size="sm" onClick={clearLogs} className="ms-auto gap-2 text-destructive">
                            <Trash2 className="size-4" />
                            تفريغ السجل
                        </Button>
                    )}
                </div>

                {logs.length === 0 ? (
                    <div className="text-center py-16 text-muted-foreground">لا توجد عمليات مسجلة بعد</div>
                ) : (
                    <div className="rounded-xl border overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/50 border-b">
                                <tr>
                                    <th className="text-right px-4 py-3 font-medium">الوقت</th>
                                    <th className="text-right px-4 py-3 font-medium">العملية</th>
                                    <th className="text-right px-4 py-3 font-medium">المستند</th>
                                    <th className="text-right px-4 py-3 font-medium">المستخدم</th>
                                    <th className="text-right px-4 py-3 font-medium">تفاصيل</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {logs.map((log) => (
                                    <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-4 py-3 text-muted-foreground font-mono text-xs whitespace-nowrap">
                                            {log.created_at}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${colorMap[log.action_color] ?? colorMap.gray}`}>
                                                {log.action_label}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            {log.document ? (
                                                <Link
                                                    href={route('documents.show', log.document.id)}
                                                    className="hover:text-primary transition-colors"
                                                >
                                                    <div className="flex items-center gap-1.5">
                                                        <FileText className="size-3.5 text-muted-foreground shrink-0" />
                                                        <span className="line-clamp-1">{log.document.title}</span>
                                                        {log.document.deleted && (
                                                            <span className="text-destructive shrink-0 text-xs">(محذوف)</span>
                                                        )}
                                                    </div>
                                                    {log.document.doc_number && (
                                                        <div className="flex items-center gap-1 mt-0.5">
                                                            <Hash className="size-3 text-muted-foreground" />
                                                            <span className="text-xs text-muted-foreground font-mono">{log.document.doc_number}</span>
                                                        </div>
                                                    )}
                                                </Link>
                                            ) : (
                                                <span className="text-muted-foreground text-xs">محذوف</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            {log.user ? (
                                                <div className="flex items-center gap-1.5">
                                                    <User className="size-3.5 text-muted-foreground shrink-0" />
                                                    <span>{log.user.name}</span>
                                                </div>
                                            ) : (
                                                <span className="text-muted-foreground text-xs">—</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-xs text-muted-foreground">
                                            {log.meta?.changed
                                                ? `تغيير: ${(log.meta.changed as string[]).join(', ')}`
                                                : log.meta?.type
                                                    ? `نوع: ${log.meta.type}`
                                                    : '—'
                                            }
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
