import { templateVariables } from '@/lib/template';
import { type DocumentType } from '@/types';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

interface Props {
    type: DocumentType;
    data: Record<string, string>;
    errors: Record<string, string>;
    onChange: (key: string, value: string) => void;
    copyPresets?: string[];
}

function Field({
    label,
    name,
    value,
    error,
    onChange,
    multiline = false,
    rows = 4,
    placeholder = '',
}: {
    label: string;
    name: string;
    value: string;
    error?: string;
    onChange: (v: string) => void;
    multiline?: boolean;
    rows?: number;
    placeholder?: string;
}) {
    return (
        <div className="space-y-1.5">
            <Label htmlFor={name}>{label}</Label>
            {multiline ? (
                <Textarea
                    id={name}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    rows={rows}
                    placeholder={placeholder}
                    className={error ? 'border-destructive' : ''}
                />
            ) : (
                <Input
                    id={name}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    className={error ? 'border-destructive' : ''}
                />
            )}
            {error && <p className="text-destructive text-xs">{error}</p>}
        </div>
    );
}

/** A field with the words printed before it, «إلى /» or «م /», which can be reworded or removed. */
function PrefixedField({ prefixLabel, prefix, onPrefix, label, name, value, error, onChange, placeholder }: {
    prefixLabel: string; prefix: string; onPrefix: (v: string) => void;
    label: string; name: string; value: string; error?: string; onChange: (v: string) => void; placeholder?: string;
}) {
    return (
        <div className="space-y-1.5">
            <Label htmlFor={name}>{label}</Label>
            <div className="flex gap-2">
                <Input
                    value={prefix}
                    onChange={(e) => onPrefix(e.target.value)}
                    aria-label={prefixLabel}
                    title="امسحها لتختفي من الكتاب"
                    placeholder="مخفية"
                    className="w-20 shrink-0 text-center"
                />
                <Input
                    id={name}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    className={error ? 'border-destructive' : ''}
                />
            </div>
            {error && <p className="text-destructive text-xs">{error}</p>}
        </div>
    );
}

function CopiesField({ value, error, onChange, presets }: {
    value: string; error?: string; onChange: (v: string) => void; presets: string[];
}) {
    function addPreset(line: string) {
        const existing = value.trim();
        const lines = existing ? existing.split('\n').map(l => l.trim()) : [];
        if (!lines.includes(line.trim())) {
            onChange(existing ? existing + '\n' + line : line);
        }
    }

    return (
        <div className="space-y-1.5">
            <Label htmlFor="copies">نسخة منه (اختياري)</Label>
            {presets.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                    {presets.map((preset, i) => (
                        <button
                            key={i}
                            type="button"
                            onClick={() => addPreset(preset)}
                            className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border border-primary/30 text-primary/80 hover:bg-primary/10 hover:border-primary transition-colors"
                        >
                            + {preset}
                        </button>
                    ))}
                </div>
            )}
            <Textarea
                id="copies"
                value={value}
                onChange={e => onChange(e.target.value)}
                rows={2}
                placeholder={"سطر لكل جهة\nمثال: الأرشيف\nالسكرتارية"}
                className={error ? 'border-destructive' : ''}
            />
            {error && <p className="text-destructive text-xs">{error}</p>}
            <p className="text-xs text-muted-foreground">كل سطر تكتبه يُحفظ تلقائياً كاقتراح للمرة القادمة</p>
        </div>
    );
}

export default function DocumentForm({ type, data, errors, onChange, copyPresets = [] }: Props) {
    const f = (key: string) => data[key] ?? '';
    const e = (key: string) => errors[`data.${key}`] || '';
    const set = (key: string) => (v: string) => onChange(key, v);

    const addressee = (label: string, placeholder = '') => (
        <PrefixedField prefixLabel="الكلمة قبل المرسَل إليه" prefix={f('to_prefix')} onPrefix={set('to_prefix')} label={label} name="to_title" value={f('to_title')} error={e('to_title')} onChange={set('to_title')} placeholder={placeholder} />
    );

    const commonFields = (
        <>
            {addressee('المرسَل إليه (المقام)', 'الأستاذ / الدكتور / السيد')}
            <Field label="اسم المستلم" name="to_name" value={f('to_name')} error={e('to_name')} onChange={set('to_name')} placeholder="اسم الشخص أو الجهة المُرسَل إليها" />
            <PrefixedField prefixLabel="الكلمة قبل الموضوع" prefix={f('subject_prefix')} onPrefix={set('subject_prefix')} label="الموضوع" name="subject" value={f('subject')} error={e('subject')} onChange={set('subject')} placeholder="موضوع الكتاب" />
            <Field label="التحية (اختياري)" name="greeting" value={f('greeting')} error={e('greeting')} onChange={set('greeting')} placeholder="بدون تحية" />
            <Field label="نص الرسالة" name="body" value={f('body')} error={e('body')} onChange={set('body')} multiline rows={6} placeholder="اكتب نص الرسالة هنا..." />
            <Field label="الختام (اختياري)" name="closing" value={f('closing')} error={e('closing')} onChange={set('closing')} placeholder="بدون ختام" />
            <CopiesField value={f('copies')} error={e('copies')} onChange={set('copies')} presets={copyPresets} />
        </>
    );

    if (type === 'كتاب_رسمي') {
        const variables = data.template_id ? templateVariables(data) : [];

        return (
            <div className="space-y-4">
                {variables.length > 0 && (
                    <div className="grid grid-cols-2 gap-4">
                        {variables.map((name) => (
                            <Field key={name} label={name} name={`var:${name}`} value={f(`var:${name}`)} onChange={set(`var:${name}`)} />
                        ))}
                    </div>
                )}
                {commonFields}
            </div>
        );
    }

    if (type === 'طلب_مواطن') return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <Field label="اسم المواطن" name="requester_name" value={f('requester_name')} error={e('requester_name')} onChange={set('requester_name')} />
                <Field label="رقم الهوية" name="requester_id" value={f('requester_id')} error={e('requester_id')} onChange={set('requester_id')} />
                <Field label="رقم الهاتف" name="requester_phone" value={f('requester_phone')} error={e('requester_phone')} onChange={set('requester_phone')} />
                <Field label="نوع الطلب" name="request_type" value={f('request_type')} error={e('request_type')} onChange={set('request_type')} />
            </div>
            <Field label="تفاصيل الطلب" name="body" value={f('body')} error={e('body')} onChange={set('body')} multiline rows={5} />
        </div>
    );

    if (type === 'نموذج_شكوى') return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <Field label="اسم الشاكي" name="complainant_name" value={f('complainant_name')} error={e('complainant_name')} onChange={set('complainant_name')} />
                <Field label="رقم الهوية" name="complainant_id" value={f('complainant_id')} error={e('complainant_id')} onChange={set('complainant_id')} />
                <Field label="رقم الهاتف" name="complainant_phone" value={f('complainant_phone')} error={e('complainant_phone')} onChange={set('complainant_phone')} />
                <Field label="المُشكى منه" name="against" value={f('against')} error={e('against')} onChange={set('against')} />
            </div>
            <Field label="تفاصيل الشكوى" name="body" value={f('body')} error={e('body')} onChange={set('body')} multiline rows={5} />
        </div>
    );

    if (type === 'دعوة_اجتماع') return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <Field label="تاريخ الاجتماع" name="meeting_date" value={f('meeting_date')} error={e('meeting_date')} onChange={set('meeting_date')} placeholder="مثال: الإثنين 2025/01/20" />
                <Field label="وقت الاجتماع" name="meeting_time" value={f('meeting_time')} error={e('meeting_time')} onChange={set('meeting_time')} placeholder="10:00 صباحاً" />
            </div>
            <Field label="مكان الاجتماع" name="meeting_location" value={f('meeting_location')} error={e('meeting_location')} onChange={set('meeting_location')} />
            <Field label="جدول الأعمال" name="agenda" value={f('agenda')} error={e('agenda')} onChange={set('agenda')} multiline rows={4} placeholder="1. ...\n2. ..." />
            <Field label="ملاحظات إضافية" name="body" value={f('body')} error={e('body')} onChange={set('body')} multiline rows={3} />
        </div>
    );

    if (type === 'كتاب_توصية') return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <Field label="اسم الموصى به" name="person_name" value={f('person_name')} error={e('person_name')} onChange={set('person_name')} />
                <Field label="المسمى الوظيفي" name="person_title" value={f('person_title')} error={e('person_title')} onChange={set('person_title')} />
            </div>
            {addressee('المرسَل إليه')}
            <Field label="نص التوصية" name="body" value={f('body')} error={e('body')} onChange={set('body')} multiline rows={6} />
        </div>
    );

    if (type === 'حضور_ومشاركة') return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <Field label="اسم الفعالية" name="event_name" value={f('event_name')} error={e('event_name')} onChange={set('event_name')} />
                <Field label="تاريخ الفعالية" name="event_date" value={f('event_date')} error={e('event_date')} onChange={set('event_date')} />
                <Field label="مكان الفعالية" name="event_location" value={f('event_location')} error={e('event_location')} onChange={set('event_location')} />
            </div>
            <Field label="قائمة الحضور" name="attendees" value={f('attendees')} error={e('attendees')} onChange={set('attendees')} multiline rows={6} placeholder="اسم الحاضر — جهته\nاسم الحاضر — جهته" />
            <Field label="ملاحظات" name="body" value={f('body')} error={e('body')} onChange={set('body')} multiline rows={3} />
        </div>
    );

    return null;
}
