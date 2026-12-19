import AppLayout from '@/layouts/app-layout';
import { Head, router, usePage } from '@inertiajs/react';
import { Server, Play, AlertTriangle, CheckCircle2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

interface MigrateResult { success: boolean; output: string }

export default function AdminSystem({ errorLines }: { errorLines: string[] }) {
    const { props } = usePage<{ flash?: { migrate_result?: MigrateResult } }>();
    const migrateResult = props.flash?.migrate_result ?? null;
    const [running, setRunning] = useState(false);

    function runMigration() {
        if (!confirm('تأكيد تشغيل migration؟ هذا سيعدّل قاعدة البيانات.')) return;
        setRunning(true);
        router.post(route('admin.system.migrate'), {}, {
            onFinish: () => setRunning(false),
        });
    }

    function clearErrorLog() {
        if (!confirm('تفريغ سجل الأخطاء؟ لا يمكن استرجاعه.')) return;
        router.delete(route('admin.system.error_log.clear'), { preserveScroll: true });
    }

    return (
        <AppLayout breadcrumbs={[
            { title: 'لوحة الإدارة', href: route('admin.dashboard') },
            { title: 'النظام', href: '#' },
        ]}>
            <Head title="النظام" />
            <div className="p-6 max-w-4xl mx-auto space-y-6">
                <div className="flex items-center gap-3">
                    <div className="bg-primary/10 text-primary rounded-lg p-2">
                        <Server className="size-5" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold">النظام</h1>
                        <p className="text-sm text-muted-foreground">إدارة قاعدة البيانات وسجل الأخطاء</p>
                    </div>
                </div>

                {/* Migration section */}
                <div className="rounded-xl border p-5 space-y-4">
                    <h2 className="font-semibold flex items-center gap-2">
                        <Play className="size-4 text-primary" />
                        تحديث قاعدة البيانات (Migrate)
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        شغّل هذا الأمر بعد رفع تحديث للسيرفر يحتوي على migrations جديدة.
                    </p>

                    <Button onClick={runMigration} disabled={running} className="gap-2">
                        <Play className="size-4" />
                        {running ? 'جاري التشغيل...' : 'تشغيل php artisan migrate --force'}
                    </Button>

                    {migrateResult && (
                        <div className={`rounded-lg border p-4 font-mono text-xs whitespace-pre-wrap leading-relaxed ${
                            migrateResult.success
                                ? 'border-green-200 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-950/30 dark:text-green-300'
                                : 'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300'
                        }`}>
                            <div className="flex items-center gap-2 mb-2">
                                {migrateResult.success
                                    ? <CheckCircle2 className="size-4" />
                                    : <AlertTriangle className="size-4" />
                                }
                                <span className="font-semibold">{migrateResult.success ? 'نجح' : 'فشل'}</span>
                            </div>
                            {migrateResult.output || 'لا يوجد output'}
                        </div>
                    )}
                </div>

                {/* Error log section */}
                <div className="rounded-xl border p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                        <h2 className="font-semibold flex items-center gap-2">
                            <AlertTriangle className="size-4 text-amber-500" />
                            سجل الأخطاء
                        </h2>
                        <Button variant="outline" size="sm" onClick={clearErrorLog} className="gap-2 text-destructive">
                            <Trash2 className="size-4" />
                            تفريغ السجل
                        </Button>
                    </div>
                    <p className="text-sm text-muted-foreground">
                        آخر 50 سطر خطأ من <code className="bg-muted px-1 py-0.5 rounded text-xs">storage/logs/laravel.log</code>
                    </p>

                    {errorLines.length === 0 ? (
                        <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
                            <CheckCircle2 className="size-4" />
                            لا توجد أخطاء مسجلة
                        </div>
                    ) : (
                        <div className="rounded-lg bg-zinc-950 dark:bg-zinc-900 border p-4 max-h-96 overflow-y-auto space-y-1">
                            {errorLines.map((line, i) => (
                                <div key={i} className="font-mono text-xs text-red-300 leading-relaxed break-all">
                                    {line}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
