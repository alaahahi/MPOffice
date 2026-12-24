import AppLayout from '@/layouts/app-layout';
import { type Document, type DocumentTemplate, type DocumentType, type OfficeSetting, type SharedData, DOCUMENT_TYPES } from '@/types';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { type ReactNode, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import DocumentForm from '@/components/document-form';
import DocumentPreview from '@/components/document-preview';
import RichTextEditor from '@/components/rich-text-editor';
import SaveAsTemplate from '@/components/save-as-template';
import { keepFormats } from '@/lib/letter';
import { DEFAULT_CLOSING, DEFAULT_GREETING, letterDate } from '@/lib/utils';
import { ArrowLeft, Save, Eye, FileText, Lock, Clock, Trash2, Plus, Pencil } from 'lucide-react';
import { clearDraft, discardDraft, formatDraftAge, loadDraft, onDraftDiscarded, saveDraft } from '@/hooks/use-draft';

const draftKey = (type: DocumentType, templateId: number | null) => (templateId ? `doc:template-${templateId}` : `doc:${type}`);

// A template is an official letter whose text starts out filled in.
const emptyForm = (type: DocumentType, template?: DocumentTemplate) => ({
    type,
    title: '',
    doc_number: '',
    // True until the number field is touched: the server then gives the next free number.
    auto_number: true,
    status: 'draft' as 'draft' | 'submitted',
    data: (template
        ? {
              template_id: String(template.id),
              template_name: template.name,
              to_title: template.to_title ?? '',
              subject: template.subject ?? '',
              body: template.body,
          }
        : {}) as Record<string, string>,
});

type FormData = ReturnType<typeof emptyForm>;

// The lift belongs to the wrapper, so that reaching for a card's own buttons does not drop it.
function TypeCard({ label, description, onClick, actions }: { label: string; description: string; onClick: () => void; actions?: ReactNode }) {
    return (
        <div className="group relative transition duration-300 ease-out motion-safe:hover:-translate-y-2">
            <button
                type="button"
                onClick={onClick}
                className="bg-card group-hover:border-gold focus-visible:border-gold flex h-full min-h-56 w-full flex-col rounded-[26px] border-2 border-transparent p-7 text-right shadow-[0_12px_30px_-18px_rgb(35_54_49/0.28)] outline-none transition duration-300 group-hover:shadow-[0_24px_40px_-20px_rgb(35_54_49/0.45)]"
            >
                <span className="bg-gold-soft text-gold-ink group-hover:bg-brand group-hover:text-gold group-focus-within:bg-brand group-focus-within:text-gold flex size-16 items-center justify-center rounded-2xl transition duration-300 motion-safe:group-hover:scale-110 motion-safe:group-hover:rotate-6">
                    <FileText className="size-8" />
                </span>
                <span className="mt-auto block pt-6 text-xl font-bold">{label}</span>
                <span className="text-muted-foreground mt-1.5 block text-sm">{description}</span>
            </button>
            {actions ? (
                <div className="absolute top-6 left-6 flex gap-2">{actions}</div>
            ) : (
                <ArrowLeft className="text-gold-ink pointer-events-none absolute top-8 left-7 size-5 translate-x-3 opacity-0 transition duration-300 group-focus-within:translate-x-0 group-focus-within:opacity-100 group-hover:translate-x-0 group-hover:opacity-100" />
            )}
        </div>
    );
}

export default function DocumentCreate({ settings, copyPresets = [], nextDocNumber = '', templates = [] }: {
    settings: OfficeSetting;
    copyPresets?: string[];
    nextDocNumber?: string;
    templates?: DocumentTemplate[];
}) {
    const { auth } = usePage<SharedData>().props;
    const userId = auth.user.id;

    // The floating drafts button links here with ?type= or ?template= to reopen a draft.
    const [initial] = useState(() => {
        const params = new URLSearchParams(window.location.search);
        const templateId = Number(params.get('template')) || null;
        const template = templates.find((t) => t.id === templateId);
        const requested: DocumentType | null = templateId
            ? 'كتاب_رسمي'
            : (DOCUMENT_TYPES.find((t) => t.value === params.get('type'))?.value ?? null);
        const draft = requested ? loadDraft<FormData>(userId, draftKey(requested, templateId)) : null;
        // A deleted template can still be reopened from its draft, but not started afresh.
        const type = templateId && !template && !draft ? null : requested;

        return { type, templateId: type ? templateId : null, template, draft };
    });

    const [selectedType, setSelectedType] = useState<DocumentType | null>(initial.type);
    const [templateId, setTemplateId] = useState<number | null>(initial.templateId);
    const [restoredAt, setRestoredAt] = useState<number | null>(initial.draft?.savedAt ?? null);
    const template = templates.find((t) => t.id === templateId);

    const { data, setData, transform, post, errors, processing } = useForm<FormData>(
        initial.draft?.data ?? emptyForm(initial.type ?? ('' as DocumentType), initial.template),
    );

    useEffect(() => {
        if (!selectedType || data.type !== selectedType) return;
        const blank = emptyForm(selectedType, template).data;
        const filled =
            [data.title, data.doc_number].some((value) => value?.trim()) ||
            Object.entries(data.data).some(([key, value]) => (value ?? '').trim() !== (blank[key] ?? '').trim());
        if (filled) saveDraft(userId, draftKey(selectedType, templateId), data);
        else clearDraft(userId, draftKey(selectedType, templateId));
    }, [data, selectedType, template, templateId, userId]);

    useEffect(
        () =>
            onDraftDiscarded((key) => {
                if (!selectedType || key !== draftKey(selectedType, templateId)) return;
                setData(emptyForm(selectedType, template));
                setRestoredAt(null);
            }),
        [selectedType, template, templateId, setData],
    );

    function selectType(type: DocumentType, chosen?: DocumentTemplate) {
        const draft = loadDraft<FormData>(userId, draftKey(type, chosen?.id ?? null));
        setData(draft?.data ?? emptyForm(type, chosen));
        setRestoredAt(draft?.savedAt ?? null);
        setTemplateId(chosen?.id ?? null);
        setSelectedType(type);
    }

    function removeTemplate(chosen: DocumentTemplate) {
        if (!confirm(`حذف القالب «${chosen.name}»؟ المستندات المنشأة منه تبقى كما هي.`)) return;
        router.delete(route('admin.templates.destroy', chosen.id), { preserveScroll: true });
    }

    function clearForm() {
        if (selectedType) discardDraft(userId, draftKey(selectedType, templateId));
    }

    function updateField(key: string, value: string) {
        const next = { ...data.data, [key]: value };
        // The formatting is measured on the lines as shown, with the usual greeting and ending in them.
        const formats = keepFormats({ greeting: DEFAULT_GREETING, closing: DEFAULT_CLOSING, ...next }).formats;
        setData('data', key === 'formats' || formats === undefined ? next : { ...next, formats });
    }

    // Drafts kept before the flag existed have no auto_number.
    const autoNumber = data.auto_number ?? !data.doc_number;
    const shownNumber = autoNumber ? nextDocNumber : data.doc_number;
    // Never touched means today; cleared means left blank, to be written by hand.
    const shownDate = data.data.date ?? letterDate();
    const isLetter = selectedType === 'كتاب_رسمي' || selectedType === 'كتاب_توصية';
    const shownData: Record<string, string> = {
        ...(isLetter ? { greeting: DEFAULT_GREETING, closing: DEFAULT_CLOSING } : {}),
        ...data.data,
        date: shownDate,
    };

    function submit(status: 'draft' | 'submitted') {
        transform((form) => ({
            ...form,
            status,
            auto_number: autoNumber,
            doc_number: autoNumber ? '' : form.doc_number,
            data: shownData,
        }));
        post(route('documents.store'), {
            onSuccess: () => { if (selectedType) clearDraft(userId, draftKey(selectedType, templateId)); },
        });
    }

    if (!selectedType) {
        return (
            <AppLayout breadcrumbs={[
                { title: 'مستنداتي', href: route('documents.index') },
                { title: 'مستند جديد', href: '#' },
            ]}>
                <Head title="مستند جديد" />
                <div className="mx-auto w-full max-w-5xl p-4 md:p-8">
                    <h1 className="text-primary mb-2 text-3xl font-bold">اختر نوع المستند</h1>
                    <p className="text-muted-foreground mb-8 text-base">اختر النوع المناسب لإنشاء المستند الرسمي</p>
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {DOCUMENT_TYPES.map((t) => (
                            <TypeCard key={t.value} label={t.label} description={t.description} onClick={() => selectType(t.value)} />
                        ))}
                        {templates.map((t) => (
                            <TypeCard
                                key={t.id}
                                label={t.name}
                                description={t.description ?? 'قالب جاهز'}
                                onClick={() => selectType('كتاب_رسمي', t)}
                                // Only added templates can be changed, and only by an admin.
                                actions={
                                    auth.user.role === 'admin' && (
                                        <>
                                            <Link
                                                href={`${route('admin.templates.index')}?edit=${t.id}`}
                                                title="تعديل القالب"
                                                className="bg-muted hover:bg-brand hover:text-brand-foreground flex size-10 items-center justify-center rounded-xl transition-colors"
                                            >
                                                <Pencil className="size-4" />
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => removeTemplate(t)}
                                                title="حذف القالب"
                                                className="bg-muted text-destructive hover:bg-destructive flex size-10 items-center justify-center rounded-xl transition-colors hover:text-white"
                                            >
                                                <Trash2 className="size-4" />
                                            </button>
                                        </>
                                    )
                                }
                            />
                        ))}
                        {auth.user.role === 'admin' && (
                            <Link
                                href={route('admin.templates.index')}
                                className="text-muted-foreground hover:border-gold hover:text-foreground flex min-h-56 flex-col items-center justify-center gap-3 rounded-[26px] border-2 border-dashed transition duration-300 motion-safe:hover:-translate-y-2"
                            >
                                <Plus className="size-8" />
                                <span className="font-bold">إضافة قالب جديد</span>
                            </Link>
                        )}
                    </div>
                </div>
            </AppLayout>
        );
    }

    const typeLabel = data.data.template_name ?? DOCUMENT_TYPES.find((t) => t.value === selectedType)?.label ?? '';

    const fakeDoc = {
        id: 0, user_id: 0, type: selectedType,
        type_label: typeLabel,
        title: data.title, doc_number: shownNumber,
        data: shownData, status: data.status,
        created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    };

    return (
        <AppLayout breadcrumbs={[
            { title: 'مستنداتي', href: route('documents.index') },
            { title: 'مستند جديد', href: '#' },
        ]}>
            <Head title="مستند جديد" />
            <div className="flex flex-col lg:h-[calc(100vh-64px)] lg:flex-row">
                {/* Form panel */}
                <div className="w-full border-b p-4 md:p-6 lg:w-1/2 lg:overflow-y-auto lg:border-e lg:border-b-0">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="bg-primary/10 text-primary rounded-lg p-2">
                            <FileText className="size-5" />
                        </div>
                        <div className="flex-1">
                            <h2 className="font-bold text-lg">
                                {typeLabel}
                            </h2>
                            <button
                                onClick={() => setSelectedType(null)}
                                className="text-xs text-muted-foreground hover:text-primary"
                            >
                                تغيير النوع
                            </button>
                        </div>
                        <button
                            type="button"
                            onClick={clearForm}
                            title="تفريغ الحقول"
                            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition-colors px-2 py-1 rounded-md hover:bg-destructive/10"
                        >
                            <Trash2 className="size-3.5" />
                            تفريغ
                        </button>
                    </div>

                    {restoredAt && (
                        <div className="mb-4 flex items-center gap-3 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-4 py-3 text-sm">
                            <Clock className="size-4 text-blue-500 shrink-0" />
                            <span className="flex-1 text-blue-700 dark:text-blue-300">
                                استرجعنا مسودتك المحفوظة {formatDraftAge(restoredAt)}
                            </span>
                            <button type="button" onClick={clearForm} className="text-xs text-muted-foreground hover:text-destructive">
                                بدء من جديد
                            </button>
                        </div>
                    )}

                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5 col-span-2">
                                <Label htmlFor="doc-title">عنوان المستند *</Label>
                                <Input id="doc-title"
                                    value={data.title}
                                    onChange={e => setData('title', e.target.value)}
                                    placeholder="عنوان وصفي للمستند"
                                    className={errors.title ? 'border-destructive' : ''}
                                />
                                {errors.title && <p className="text-destructive text-xs">{errors.title}</p>}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="doc-number">العدد</Label>
                                <Input id="doc-number"
                                    value={shownNumber}
                                    onChange={e => setData(form => ({ ...form, doc_number: e.target.value, auto_number: false }))}
                                    placeholder="يُكتب باليد"
                                />
                                <p className="text-xs text-muted-foreground">تلقائي. امسحه ليبقى فارغاً وتكتبه باليد</p>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="doc-date">التاريخ</Label>
                                <Input id="doc-date"
                                    value={shownDate}
                                    onChange={e => updateField('date', e.target.value)}
                                    placeholder="يُكتب باليد"
                                />
                                <p className="text-xs text-muted-foreground">تاريخ اليوم. امسحه لتكتبه باليد</p>
                            </div>
                        </div>

                        <div className="border-t pt-4">
                            <DocumentForm
                                type={selectedType}
                                data={shownData}
                                errors={errors as Record<string, string>}
                                onChange={updateField}
                                copyPresets={copyPresets}
                            />
                        </div>

                        {/* Internal admin fields */}
                        <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 space-y-3">
                            <div className="flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-400">
                                <Lock className="size-3.5" />
                                معلومات إدارية — لا تظهر في المستند المطبوع
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="col-span-2 space-y-1.5">
                                    <Label htmlFor="internal-name" className="text-amber-800 dark:text-amber-300 text-xs">اسم المستفيد</Label>
                                    <Input
                                        id="internal-name"
                                        value={data.data?.internal_name ?? ''}
                                        onChange={e => updateField('internal_name', e.target.value)}
                                        className="bg-white dark:bg-amber-950/50 border-amber-200 dark:border-amber-700 text-sm"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-amber-800 dark:text-amber-300 text-xs">رقم تليفون المستفيد</Label>
                                    <Input
                                        value={data.data?.internal_phone ?? ''}
                                        onChange={e => updateField('internal_phone', e.target.value)}
                                        placeholder="+964 7XX XXX XXXX"
                                        className="bg-white dark:bg-amber-950/50 border-amber-200 dark:border-amber-700 text-sm"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-amber-800 dark:text-amber-300 text-xs">ملاحظة داخلية</Label>
                                    <Textarea
                                        value={data.data?.internal_note ?? ''}
                                        onChange={e => updateField('internal_note', e.target.value)}
                                        rows={2}
                                        placeholder="ملاحظات للاستخدام الداخلي..."
                                        className="bg-white dark:bg-amber-950/50 border-amber-200 dark:border-amber-700 text-sm resize-none"
                                    />
                                </div>
                            </div>
                        </div>

                        {isLetter && (
                            <SaveAsTemplate data={data.data} suggestedName={data.data.subject || data.title} />
                        )}

                        <div className="flex gap-2 pt-2">
                            <Button
                                onClick={() => submit('draft')}
                                disabled={processing}
                                variant="outline"
                                className="flex-1"
                            >
                                <Save className="size-4 me-2" />
                                حفظ كمسودة
                            </Button>
                            <Button
                                onClick={() => submit('submitted')}
                                disabled={processing}
                                className="flex-1"
                            >
                                إرسال
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Preview panel */}
                <div className="bg-muted/30 w-full p-4 md:p-6 lg:w-1/2 lg:overflow-y-auto">
                    <div className="flex items-center gap-2 mb-4 text-sm text-muted-foreground">
                        <Eye className="size-4" />
                        <span>معاينة المستند</span>
                    </div>
                    {isLetter ? (
                        <RichTextEditor value={shownData.formats} onChange={(formats) => updateField('formats', formats)}>
                            <div className="bg-white shadow-md rounded-lg p-8 min-h-[600px] border">
                                <DocumentPreview document={fakeDoc as Document} settings={settings} />
                            </div>
                        </RichTextEditor>
                    ) : (
                        <div className="bg-white shadow-md rounded-lg p-8 min-h-[600px] border">
                            <DocumentPreview document={fakeDoc as Document} settings={settings} />
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
