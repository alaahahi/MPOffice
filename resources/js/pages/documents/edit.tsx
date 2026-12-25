import AppLayout from '@/layouts/app-layout';
import { type Document, type OfficeSetting } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import DocumentForm from '@/components/document-form';
import DocumentPreview from '@/components/document-preview';
import RichTextEditor from '@/components/rich-text-editor';
import SaveAsTemplate from '@/components/save-as-template';
import { keepFormats } from '@/lib/letter';
import { LETTER_DEFAULTS, letterDate } from '@/lib/utils';
import AttachmentManager from '@/components/attachment-manager';
import { Save, Eye, Lock } from 'lucide-react';

export default function DocumentEdit({ document: doc, settings, copyPresets = [] }: {
    document: Document; settings: OfficeSetting; copyPresets?: string[];
}) {
    const { data, setData, transform, put, errors, processing } = useForm({
        type: doc.type,
        title: doc.title,
        doc_number: doc.doc_number || '',
        status: doc.status,
        // Documents saved before dates were stored show the day they were made.
        data: {
            ...doc.data,
            date: doc.data && 'date' in doc.data ? (doc.data.date ?? '') : letterDate(new Date(doc.created_at)),
            // A stored empty value was removed on purpose; a missing one is the usual wording.
            greeting: doc.data && 'greeting' in doc.data ? (doc.data.greeting ?? '') : LETTER_DEFAULTS.greeting,
            to_prefix: doc.data && 'to_prefix' in doc.data ? (doc.data.to_prefix ?? '') : LETTER_DEFAULTS.to_prefix,
            subject_prefix: doc.data && 'subject_prefix' in doc.data ? (doc.data.subject_prefix ?? '') : LETTER_DEFAULTS.subject_prefix,
            closing: doc.data?.closing ?? '',
        } as Record<string, string>,
    });

    function updateField(key: string, value: string) {
        const next = { ...data.data, [key]: value };
        setData('data', key === 'formats' ? next : keepFormats(next));
    }

    function submit(status: 'draft' | 'submitted') {
        transform((form) => ({ ...form, status }));
        put(route('documents.update', doc.id));
    }

    const fakeDoc = { ...doc, ...data };

    return (
        <AppLayout breadcrumbs={[
            { title: 'مستنداتي', href: route('documents.index') },
            { title: doc.title, href: route('documents.show', doc.id) },
            { title: 'تعديل', href: '#' },
        ]}>
            <Head title={`تعديل: ${doc.title}`} />
            <div className="flex flex-col lg:h-[calc(100vh-64px)] lg:flex-row">
                {/* Form */}
                <div className="w-full border-b p-4 md:p-6 lg:w-1/2 lg:overflow-y-auto lg:border-e lg:border-b-0">
                    <h2 className="font-bold text-lg mb-6">
                        تعديل: {doc.type_label}
                    </h2>

                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5 col-span-2">
                                <Label>عنوان المستند *</Label>
                                <Input
                                    value={data.title}
                                    onChange={e => setData('title', e.target.value)}
                                    className={errors.title ? 'border-destructive' : ''}
                                />
                                {errors.title && <p className="text-destructive text-xs">{errors.title}</p>}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="doc-number">العدد</Label>
                                <Input
                                    id="doc-number"
                                    placeholder="يُكتب باليد"
                                    value={data.doc_number}
                                    onChange={e => setData('doc_number', e.target.value)}
                                    className="font-mono"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="doc-date">التاريخ</Label>
                                <Input
                                    id="doc-date" dir="ltr" className="text-right"
                                    placeholder="يُكتب باليد"
                                    value={data.data?.date ?? ''}
                                    onChange={e => updateField('date', e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="border-t pt-4">
                            <DocumentForm
                                type={doc.type}
                                data={data.data}
                                errors={errors as Record<string, string>}
                                onChange={updateField}
                                copyPresets={copyPresets}
                            />
                        </div>

                        {(doc.type === 'كتاب_رسمي' || doc.type === 'كتاب_توصية') && (
                            <SaveAsTemplate data={data.data} suggestedName={data.data.subject || data.title} />
                        )}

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

                        <div className="flex gap-2 pt-2">
                            <Button onClick={() => submit('draft')} disabled={processing} variant="outline" className="flex-1">
                                <Save className="size-4 me-2" /> حفظ مسودة
                            </Button>
                            <Button onClick={() => submit('submitted')} disabled={processing} className="flex-1">
                                حفظ وإرسال
                            </Button>
                        </div>

                        <div className="border-t pt-4">
                            <AttachmentManager
                                documentId={doc.id}
                                attachments={doc.attachments ?? []}
                            />
                        </div>
                    </div>
                </div>

                {/* Preview */}
                <div className="bg-muted/30 w-full p-4 md:p-6 lg:w-1/2 lg:overflow-y-auto">
                    <div className="flex items-center gap-2 mb-4 text-sm text-muted-foreground">
                        <Eye className="size-4" /> <span>معاينة</span>
                    </div>
                    {doc.type === 'كتاب_رسمي' || doc.type === 'كتاب_توصية' ? (
                        <RichTextEditor value={data.data.formats} onChange={(formats) => updateField('formats', formats)}>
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
