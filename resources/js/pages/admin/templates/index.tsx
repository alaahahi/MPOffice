import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { templateVariables } from '@/lib/template';
import { type DocumentTemplate } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';

const blank = { name: '', description: '', to_title: '', subject: '', body: '' };

const formOf = (template: DocumentTemplate) => ({
    name: template.name,
    description: template.description ?? '',
    to_title: template.to_title ?? '',
    subject: template.subject ?? '',
    body: template.body,
});

export default function AdminTemplates({ templates }: { templates: DocumentTemplate[] }) {
    // A card on the "new document" screen links here with ?edit=.
    const [requested] = useState(() => templates.find((t) => t.id === Number(new URLSearchParams(window.location.search).get('edit'))));
    const [editing, setEditing] = useState<number | null>(requested?.id ?? null);
    const { data, setData, post, put, errors, processing, clearErrors } = useForm(requested ? formOf(requested) : blank);
    const variables = templateVariables(data);

    function reset() {
        setEditing(null);
        setData(blank);
        clearErrors();
    }

    function edit(template: DocumentTemplate) {
        setEditing(template.id);
        clearErrors();
        setData(formOf(template));
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function submit(e: React.FormEvent) {
        e.preventDefault();
        const options = { preserveScroll: true, onSuccess: reset };
        if (editing) put(route('admin.templates.update', editing), options);
        else post(route('admin.templates.store'), options);
    }

    function remove(template: DocumentTemplate) {
        if (!confirm(`حذف القالب «${template.name}»؟ المستندات المنشأة منه تبقى كما هي.`)) return;
        router.delete(route('admin.templates.destroy', template.id), {
            preserveScroll: true,
            onSuccess: () => editing === template.id && reset(),
        });
    }

    const field = (key: keyof typeof blank, label: string, placeholder = '') => (
        <div className="space-y-1.5">
            <Label htmlFor={`template-${key}`}>{label}</Label>
            <Input id={`template-${key}`} value={data[key]} onChange={(e) => setData(key, e.target.value)} placeholder={placeholder} />
            {errors[key] && <p className="text-destructive text-xs">{errors[key]}</p>}
        </div>
    );

    return (
        <AppLayout breadcrumbs={[
            { title: 'الإدارة', href: route('admin.dashboard') },
            { title: 'القوالب', href: '#' },
        ]}>
            <Head title="القوالب" />
            <div className="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-6">
                <h1 className="text-primary text-2xl font-bold">قوالب المستندات</h1>

                <form onSubmit={submit} className="bg-card grid gap-4 rounded-xl border p-6 md:grid-cols-2">
                    <h2 className="font-bold md:col-span-2">{editing ? 'تعديل القالب' : 'قالب جديد'}</h2>
                    {field('name', 'اسم القالب *', 'كتاب شكر')}
                    {field('description', 'وصف مختصر', 'يظهر تحت الاسم عند اختيار النوع')}
                    {field('to_title', 'المرسَل إليه (المقام)', 'الأستاذ')}
                    {field('subject', 'الموضوع', 'شكر وتقدير')}
                    <div className="space-y-1.5 md:col-span-2">
                        <Label htmlFor="template-body">نص القالب *</Label>
                        <Textarea id="template-body" rows={8} value={data.body} onChange={(e) => setData('body', e.target.value)} />
                        {errors.body && <p className="text-destructive text-xs">{errors.body}</p>}
                        <p className="text-muted-foreground text-xs">
                            اكتب أي معلومة متغيرة بين قوسين مثل {'{اسم الموظف}'} لتصير حقلاً يُملأ عند إنشاء المستند.
                        </p>
                        {variables.length > 0 && <p className="text-gold-ink text-xs font-medium">الحقول: {variables.join('، ')}</p>}
                    </div>
                    <div className="flex gap-2 md:col-span-2">
                        <Button type="submit" disabled={processing} className="flex-1">
                            {editing ? 'حفظ التعديل' : 'إضافة القالب'}
                        </Button>
                        {editing && (
                            <Button type="button" variant="outline" onClick={reset}>
                                إلغاء
                            </Button>
                        )}
                    </div>
                </form>

                {templates.length === 0 ? (
                    <p className="text-muted-foreground text-center text-sm">لا توجد قوالب بعد.</p>
                ) : (
                    <ul className="grid gap-3 md:grid-cols-2">
                        {templates.map((template) => (
                            <li key={template.id} className="bg-card flex items-start gap-3 rounded-xl border p-4">
                                <div className="min-w-0 flex-1">
                                    <div className="truncate font-bold">{template.name}</div>
                                    <div className="text-muted-foreground truncate text-xs">{template.description || template.body}</div>
                                </div>
                                <button type="button" onClick={() => edit(template)} title="تعديل" className="text-muted-foreground hover:text-primary p-1.5">
                                    <Pencil className="size-4" />
                                </button>
                                <button type="button" onClick={() => remove(template)} title="حذف" className="text-muted-foreground hover:text-destructive p-1.5">
                                    <Trash2 className="size-4" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </AppLayout>
    );
}
