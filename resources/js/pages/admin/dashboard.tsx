import Sparkline from '@/components/dashboard/sparkline';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { DOCUMENT_TYPES, type Document, type OfficeSetting, type SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowLeft,
    ArrowUp,
    CalendarDays,
    FileCheck,
    FileClock,
    FilePlus,
    FileText,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    Send,
    Trash2,
    UserPlus,
    Users,
} from 'lucide-react';
import { type FormEvent, type ReactNode, useState } from 'react';

interface Props {
    stats: { total_documents: number; total_users: number; draft_docs: number; submitted_docs: number };
    months: string[];
    series: { all: number[]; submitted: number[]; drafts: number[]; activity: number[] };
    latest: (Document & { attachments_count: number }) | null;
    drafts: Document[];
    types: { type: string; label: string; total: number; series: number[] }[];
    activity: { id: number; action: string; label: string; at: string; user?: string; title?: string; doc_number?: string; document_id?: number }[];
    users: { id: number; name: string }[];
    settings: OfficeSetting;
}

const MONTHS = ['ك2', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'ت1', 'ت2', 'ك1'];
const LOCALE = 'ar-IQ-u-nu-latn';

const card = 'rounded-[26px] bg-card shadow-[0_1px_2px_rgb(35_54_49/0.05),0_12px_30px_-18px_rgb(35_54_49/0.28)]';
const heroCard = 'rounded-[26px] bg-brand text-brand-foreground shadow-[0_12px_30px_-18px_rgb(35_54_49/0.5)]';
const field = 'flex h-11 min-w-0 items-center gap-2.5 rounded-full bg-muted px-4 text-[13px] font-semibold';
const input = 'w-full min-w-0 bg-transparent outline-none placeholder:text-muted-foreground';
const ghostPill = 'rounded-full border bg-card px-4 py-1.5 text-xs font-semibold transition-colors hover:bg-muted';
const goldPill = 'bg-gold rounded-full font-bold text-[#20302b] shadow-[0_10px_22px_-12px_var(--gold)] transition-opacity hover:opacity-90';

const date = (value: string, options: Intl.DateTimeFormatOptions) => new Date(value).toLocaleDateString(LOCALE, options);

const daysSince = (value: string) => Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000));

const age = (value: string) => {
    const days = daysSince(value);
    return days === 0 ? 'اليوم' : days === 1 ? 'منذ يوم' : days === 2 ? 'منذ يومين' : days <= 10 ? `منذ ${days} أيام` : `منذ ${days} يوماً`;
};

const recipientOf = (doc: Document) =>
    doc.data?.to_name || doc.data?.requester_name || doc.data?.complainant_name || doc.data?.person_name || doc.data?.event_name || doc.title;

function Delta({ values }: { values: number[] }) {
    const [previous, current] = values.slice(-2);
    if (!previous) return null;
    const change = Math.round(((current - previous) / previous) * 100);
    const Arrow = change < 0 ? ArrowDown : ArrowUp;
    return (
        <span
            className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold',
                change < 0 ? 'bg-red-500/10 text-red-700 dark:text-red-400' : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
            )}
            dir="ltr"
        >
            <Arrow className="size-3" />
            {Math.abs(change)}%
        </span>
    );
}

function StatCard({
    icon: Icon,
    label,
    value,
    series,
    footer,
    href,
    dark,
}: {
    icon: typeof FileText;
    label: string;
    value: number;
    series: number[];
    footer: ReactNode;
    href: string;
    dark?: boolean;
}) {
    return (
        <Link
            href={href}
            className={cn('flex min-h-44 flex-col overflow-hidden transition-transform hover:-translate-y-0.5', dark ? heroCard : card)}
        >
            <div className="p-4">
                <div className="flex items-center gap-2.5">
                    <span
                        className={cn(
                            'flex size-8 items-center justify-center rounded-full',
                            dark ? 'text-gold bg-white/10' : 'bg-gold-soft text-gold-ink',
                        )}
                    >
                        <Icon className="size-4" />
                    </span>
                    <span className="text-xs font-bold opacity-75">{label}</span>
                </div>
                <p className="mt-3 text-2xl font-semibold">{value}</p>
            </div>
            <Sparkline values={series} className={cn('mt-auto h-12 w-full', dark ? 'text-gold' : 'text-gold-ink')} />
            <div className="flex min-h-10 items-center justify-between gap-2 px-4 py-2 text-xs">{footer}</div>
        </Link>
    );
}

function Panel({
    title,
    sub,
    aside,
    children,
    className,
}: {
    title: string;
    sub: string;
    aside?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section className={cn('p-5', card, className)}>
            <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                    <h2 className="text-[13px] font-bold">{title}</h2>
                    <p className="text-muted-foreground mt-0.5 text-xs">{sub}</p>
                </div>
                {aside}
            </div>
            {children}
        </section>
    );
}

function SearchCard({ users }: { users: Props['users'] }) {
    const empty = { search: '', type: '', user_id: '', status: '', from: '', to: '' };
    const [filters, setFilters] = useState(empty);
    const set = (key: keyof typeof empty, value: string) => setFilters((current) => ({ ...current, [key]: value }));

    function submit(e: FormEvent) {
        e.preventDefault();
        router.get(route('admin.documents.index'), Object.fromEntries(Object.entries(filters).filter(([, value]) => value)));
    }

    return (
        <form onSubmit={submit} role="search" className={cn('grid grid-cols-1 gap-3 p-5 md:grid-cols-2 xl:grid-cols-4', card)}>
            <div className="relative grid grid-cols-2 gap-1 md:col-span-2">
                <label className={cn(field, 'rounded-l-md pl-6')}>
                    <Search className="size-4 shrink-0 opacity-60" />
                    <input
                        className={input}
                        value={filters.search}
                        onChange={(e) => set('search', e.target.value)}
                        placeholder="الاسم أو رقم المستند"
                    />
                </label>
                <label className={cn(field, 'rounded-r-md pr-6')}>
                    <FileText className="size-4 shrink-0 opacity-60" />
                    <select className={input} value={filters.type} onChange={(e) => set('type', e.target.value)}>
                        <option value="">كل الأنواع</option>
                        {DOCUMENT_TYPES.map((t) => (
                            <option key={t.value} value={t.value}>
                                {t.label}
                            </option>
                        ))}
                    </select>
                </label>
                <button
                    type="button"
                    onClick={() => setFilters(empty)}
                    title="تفريغ البحث"
                    className="bg-brand text-brand-foreground border-card absolute top-1/2 left-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px]"
                >
                    <RotateCcw className="size-4" />
                </button>
            </div>
            <label className={field}>
                <CalendarDays className="size-4 shrink-0 opacity-60" />
                <span className="text-muted-foreground shrink-0">من</span>
                <input type="date" className={input} value={filters.from} onChange={(e) => set('from', e.target.value)} />
            </label>
            <label className={field}>
                <Users className="size-4 shrink-0 opacity-60" />
                <select className={input} value={filters.user_id} onChange={(e) => set('user_id', e.target.value)}>
                    <option value="">كل المستخدمين</option>
                    {users.map((u) => (
                        <option key={u.id} value={u.id}>
                            {u.name}
                        </option>
                    ))}
                </select>
            </label>

            <div className="bg-muted grid grid-cols-3 rounded-full p-1 md:col-span-2">
                {[
                    ['', 'الكل'],
                    ['draft', 'مسودة'],
                    ['submitted', 'مُرسَل'],
                ].map(([value, label]) => (
                    <button
                        key={value}
                        type="button"
                        onClick={() => set('status', value)}
                        aria-pressed={filters.status === value}
                        className={cn(
                            'h-9 rounded-full text-xs font-bold transition-colors',
                            filters.status === value && 'bg-brand text-brand-foreground',
                        )}
                    >
                        {label}
                    </button>
                ))}
            </div>
            <label className={field}>
                <CalendarDays className="size-4 shrink-0 opacity-60" />
                <span className="text-muted-foreground shrink-0">إلى</span>
                <input type="date" className={input} value={filters.to} onChange={(e) => set('to', e.target.value)} />
            </label>
            <button type="submit" className={cn(goldPill, 'h-11 text-[13px]')}>
                بحث
            </button>
        </form>
    );
}

function LatestCard({ latest, settings }: { latest: Props['latest']; settings: OfficeSetting }) {
    const submitted = latest?.status === 'submitted';
    const steps = latest
        ? [
              { label: 'أُنشئ', done: true },
              { label: 'المرفقات', done: latest.attachments_count > 0 },
              { label: 'أُرسل', done: submitted },
          ]
        : [];

    return (
        <article className={cn('flex flex-col p-6 md:col-span-2 xl:col-span-1 xl:row-span-2', heroCard)}>
            <div className="flex items-center justify-between gap-3">
                <span className="text-gold text-xs font-bold">آخر مستند</span>
                <span className="flex items-center gap-2 text-xs font-bold">
                    {settings.logo_path && <img src={`/storage/${settings.logo_path}`} alt="" className="size-7 object-contain" />}
                    {settings.mp_name_ar}
                </span>
            </div>

            {latest ? (
                <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    <div className="min-w-0">
                        <p className="text-[11px] font-bold opacity-70">من</p>
                        <p className="truncate text-2xl font-bold">{latest.user?.name}</p>
                        <p className="text-xs opacity-75">المكتب</p>
                    </div>
                    <div className="text-center">
                        <p className="text-gold text-3xl font-bold">{daysSince(latest.created_at)}</p>
                        <p className="text-[11px] font-bold opacity-80">يوم على الإنشاء</p>
                    </div>
                    <div className="min-w-0 text-left">
                        <p className="text-[11px] font-bold opacity-70">إلى</p>
                        <p className="truncate text-2xl font-bold">{recipientOf(latest)}</p>
                        <p className="truncate text-xs opacity-75">{latest.title}</p>
                    </div>
                </div>
            ) : (
                <p className="mt-4 text-2xl font-bold">لا توجد مستندات بعد</p>
            )}

            <div className="mt-auto pt-5">
                {latest ? (
                    <>
                        <dl className="grid grid-cols-3 gap-3 border-t border-dashed border-white/25 pt-4 md:grid-cols-6">
                            {[
                                ['التاريخ', date(latest.created_at, { day: 'numeric', month: 'short' })],
                                ['الرقم', latest.doc_number || '—'],
                                ['النوع', latest.type_label],
                                ['الساعة', new Date(latest.created_at).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' })],
                                ['المرفقات', latest.attachments_count],
                                ['الحالة', submitted ? 'مُرسَل' : 'مسودة'],
                            ].map(([term, value]) => (
                                <div key={term} className="min-w-0">
                                    <dt className="text-[10px] font-bold opacity-65">{term}</dt>
                                    <dd className="truncate text-xs font-bold">{value}</dd>
                                </div>
                            ))}
                        </dl>
                        <div className="mt-4 flex items-end justify-between gap-4">
                            <ol className="flex flex-1">
                                {steps.map((step, i) => (
                                    <li key={step.label} className="relative flex-1">
                                        {i < steps.length - 1 && <span className="absolute top-2.5 right-5 left-0 h-px bg-white/30" />}
                                        <span
                                            className={cn(
                                                'block size-5 rounded-full border-2',
                                                step.done ? 'border-gold bg-gold/25' : 'border-white/30 bg-white/15',
                                            )}
                                        />
                                        <span className={cn('mt-1 block text-[11px]', step.done ? 'font-bold' : 'opacity-70')}>{step.label}</span>
                                    </li>
                                ))}
                            </ol>
                            <Link href={route('documents.show', latest.id)} className={cn(goldPill, 'flex items-center gap-2 px-5 py-2.5 text-xs')}>
                                عرض المستند <ArrowLeft className="size-4" />
                            </Link>
                        </div>
                    </>
                ) : (
                    <Link href={route('documents.create')} className={cn(goldPill, 'self-start px-5 py-2.5 text-xs')}>
                        أنشئ أول مستند
                    </Link>
                )}
            </div>
        </article>
    );
}

const activityIcon: Record<string, typeof FileText> = { created: Plus, updated: Pencil, deleted: Trash2, restored: RotateCcw, submitted: Send };

export default function AdminDashboard({ stats, months, series, latest, drafts, types, activity, users, settings }: Props) {
    const { auth } = usePage<SharedData>().props;
    const greeting = new Date().getHours() < 12 ? 'صباح الخير' : 'مساء الخير';
    const max = Math.max(...series.all, 1);
    const yearTotal = series.all.reduce((sum, n) => sum + n, 0);

    return (
        <AppLayout>
            <Head title="الإحصائيات" />
            <div className="w-full min-w-0 space-y-5 p-4 md:p-6">
                <SearchCard users={users} />

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-xl font-semibold">الإحصائيات</h1>
                        <p className="text-muted-foreground text-xs">
                            {greeting}، {auth.user.name}.{' '}
                            {stats.draft_docs > 0 ? `المسودات بانتظار الإرسال: ${stats.draft_docs}.` : 'لا توجد مسودات معلّقة.'}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Link href={route('admin.users.create')} className={cn(ghostPill, 'flex items-center gap-2 px-5 py-2.5')}>
                            <UserPlus className="size-4" /> مستخدم جديد
                        </Link>
                        <Link
                            href={route('documents.create')}
                            className="bg-brand text-brand-foreground flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
                        >
                            <FilePlus className="size-4" /> مستند جديد
                        </Link>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-[minmax(0,3.2fr)_repeat(2,minmax(0,1fr))]">
                    <LatestCard latest={latest} settings={settings} />
                    <StatCard
                        dark
                        icon={FileText}
                        label="المستندات"
                        value={stats.total_documents}
                        series={series.all}
                        href={route('admin.documents.index')}
                        footer={
                            <>
                                <span className="opacity-80">في الأرشيف</span>
                                <span className="text-gold font-bold">عرض</span>
                            </>
                        }
                    />
                    <StatCard
                        icon={FileCheck}
                        label="المُرسَلة"
                        value={stats.submitted_docs}
                        series={series.submitted}
                        href={`${route('admin.documents.index')}?status=submitted`}
                        footer={
                            <>
                                <span className="flex items-center gap-2">
                                    <Delta values={series.submitted} />
                                    عن الشهر الماضي
                                </span>
                            </>
                        }
                    />
                    <StatCard
                        icon={FileClock}
                        label="المسودات"
                        value={stats.draft_docs}
                        series={series.drafts}
                        href={`${route('admin.documents.index')}?status=draft`}
                        footer={<span>قيد التحرير</span>}
                    />
                    <StatCard
                        icon={Users}
                        label="المستخدمون"
                        value={stats.total_users}
                        series={series.activity}
                        href={route('admin.users.index')}
                        footer={<span>الخط: العمليات شهرياً</span>}
                    />
                </div>

                <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                    <Panel
                        title="حركة المستندات"
                        sub="آخر 12 شهراً"
                        className="flex flex-col"
                        aside={
                            <div className="text-left">
                                <p className="text-xl font-semibold">{yearTotal}</p>
                                <Delta values={series.all} />
                            </div>
                        }
                    >
                        <div className="flex min-h-52 flex-1 items-stretch justify-between gap-2 max-sm:gap-1">
                            {series.all.map((value, i) => (
                                <div key={months[i]} className="flex flex-col items-center gap-2" title={`${months[i]}: ${value}`}>
                                    <div className="bg-muted relative w-7 flex-1 overflow-hidden rounded-full max-sm:w-4">
                                        <span
                                            className={cn(
                                                'absolute inset-x-0 bottom-0 rounded-full',
                                                i === 11 ? 'bg-gold' : 'bg-brand dark:bg-[#4b665e]',
                                            )}
                                            style={{ height: value ? `${Math.max((value / max) * 100, 12)}%` : '4px' }}
                                        />
                                    </div>
                                    <span className="text-muted-foreground text-[11px] font-semibold">{MONTHS[Number(months[i].slice(5)) - 1]}</span>
                                </div>
                            ))}
                        </div>
                    </Panel>

                    <Panel
                        title="بانتظار الإرسال"
                        sub={`عدد المسودات: ${stats.draft_docs}`}
                        aside={
                            <Link href={`${route('admin.documents.index')}?status=draft`} className={ghostPill}>
                                كل المسودات
                            </Link>
                        }
                    >
                        {drafts.length === 0 && <p className="text-muted-foreground py-10 text-center text-sm">لا توجد مسودات</p>}
                        <ul className="space-y-2">
                            {drafts.map((doc) => (
                                <li key={doc.id}>
                                    <Link
                                        href={route('documents.show', doc.id)}
                                        className="hover:bg-muted flex items-center gap-3 rounded-2xl p-1.5 transition-colors"
                                    >
                                        <span className="bg-brand text-brand-foreground flex size-11 shrink-0 flex-col items-center justify-center rounded-xl leading-tight">
                                            <span className="text-base font-bold">{new Date(doc.created_at).getDate()}</span>
                                            <span className="text-gold text-[9px] font-bold">{MONTHS[new Date(doc.created_at).getMonth()]}</span>
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-[13px] font-semibold">{doc.title}</span>
                                            <span className="text-muted-foreground block truncate text-xs">
                                                {doc.doc_number} · {doc.type_label} · {doc.user?.name}
                                            </span>
                                        </span>
                                        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-800 dark:text-sky-300">
                                            <span className="size-1.5 rounded-full bg-current" />
                                            {age(doc.created_at)}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </Panel>
                </div>

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    <Panel
                        title="أنواع المستندات"
                        sub="الأكثر استخداماً خلال 12 شهراً"
                        aside={
                            <Link href={route('admin.documents.index')} className={ghostPill}>
                                الكل
                            </Link>
                        }
                    >
                        <ul className="divide-y">
                            {types.map((t) => (
                                <li key={t.type}>
                                    <Link
                                        href={`${route('admin.documents.index')}?type=${encodeURIComponent(t.type)}`}
                                        className="flex items-center gap-3 py-3"
                                    >
                                        <span className="w-24 shrink-0 text-xs font-bold">{t.label}</span>
                                        <Sparkline values={t.series} className="text-gold-ink h-8 min-w-0 flex-1" />
                                        <span className="w-12 shrink-0 text-left text-sm font-bold">{t.total}</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </Panel>

                    <Panel
                        title="آخر العمليات"
                        sub="سجل المستندات"
                        aside={
                            <Link href={route('admin.logs.index')} className={ghostPill}>
                                الكل
                            </Link>
                        }
                    >
                        {activity.length === 0 && <p className="text-muted-foreground py-10 text-center text-sm">لا توجد عمليات مسجلة بعد</p>}
                        <ul className="space-y-3">
                            {activity.map((log) => {
                                const Icon = activityIcon[log.action] ?? FileText;
                                const row = (
                                    <>
                                        <span
                                            className={cn(
                                                'flex size-9 shrink-0 items-center justify-center rounded-full',
                                                log.action === 'created'
                                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                                    : log.action === 'deleted'
                                                      ? 'bg-red-500/10 text-red-700 dark:text-red-400'
                                                      : 'bg-muted',
                                            )}
                                        >
                                            <Icon className="size-4" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-[13px] font-semibold">
                                                {log.label} · {log.title ?? 'مستند محذوف'}
                                            </span>
                                            <span className="text-muted-foreground block truncate text-xs">
                                                {date(log.at, { day: 'numeric', month: 'short' })} · {log.user ?? '—'}
                                            </span>
                                        </span>
                                        <span className="shrink-0 text-xs font-bold" dir="ltr">
                                            {log.doc_number}
                                        </span>
                                    </>
                                );
                                return (
                                    <li key={log.id}>
                                        {log.document_id ? (
                                            <Link href={route('documents.show', log.document_id)} className="flex items-center gap-3">
                                                {row}
                                            </Link>
                                        ) : (
                                            <div className="flex items-center gap-3">{row}</div>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </Panel>
                </div>
            </div>
        </AppLayout>
    );
}
