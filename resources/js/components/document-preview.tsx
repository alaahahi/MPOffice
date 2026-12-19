import { fillTemplate } from '@/lib/template';
import { type Document, type OfficeSetting } from '@/types';

interface Props {
    document: Document;
    settings: OfficeSetting;
    marginTop?: number;
    showHeader?: boolean;
}

function HeaderLine({ settings }: { settings: OfficeSetting }) {
    return (
        <div className="border-b-2 border-primary pb-3 mb-4">
            {/* Bilingual header */}
            <div className="flex justify-between items-start">
                <div className="text-right flex-1">
                    <div className="font-bold text-primary text-sm leading-tight">{settings.office_name_ar}</div>
                    <div className="font-bold text-base mt-0.5">{settings.mp_name_ar}</div>
                    <div className="text-muted-foreground text-xs">{settings.mp_title_ar}</div>
                    {settings.committee_ar && <div className="text-xs text-muted-foreground">{settings.committee_ar}</div>}
                </div>

                {/* Logo / Emblem */}
                <div className="mx-4 flex flex-col items-center shrink-0">
                    {settings.logo_path ? (
                        <img
                            src={`/storage/${settings.logo_path}`}
                            alt="شعار المكتب"
                            className="w-16 h-16 object-contain"
                        />
                    ) : (
                        <div className="w-14 h-14 rounded-full border-2 border-primary/30 flex items-center justify-center bg-primary/5">
                            <span className="text-primary/40 text-xs">شعار</span>
                        </div>
                    )}
                </div>

                <div className="text-left flex-1">
                    <div className="font-bold text-primary text-sm leading-tight">{settings.office_name_en}</div>
                    <div className="font-bold text-base mt-0.5">{settings.mp_name_en}</div>
                    <div className="text-muted-foreground text-xs">{settings.mp_title_en}</div>
                    {settings.committee_en && <div className="text-xs text-muted-foreground">{settings.committee_en}</div>}
                </div>
            </div>
        </div>
    );
}

function DocMeta({ doc }: { doc: Document }) {
    return (
        <div className="flex justify-between items-center mb-4 text-sm">
            <div className="text-right">
                {doc.doc_number && (
                    <span>الرقم: <strong>{doc.doc_number}</strong></span>
                )}
            </div>
            <div className="text-left text-muted-foreground">
                {doc.data?.date || new Date(doc.created_at).toLocaleDateString('ar-IQ')}
            </div>
        </div>
    );
}

function Footer({ settings }: { settings: OfficeSetting }) {
    if (!settings.phone && !settings.email && !settings.address) return null;
    return (
        <div className="mt-8 pt-3 border-t border-primary/30 text-xs text-muted-foreground flex gap-4 justify-center">
            {settings.phone && <span>📞 {settings.phone}</span>}
            {settings.email && <span>✉ {settings.email}</span>}
            {settings.address && <span>📍 {settings.address}</span>}
        </div>
    );
}

export default function DocumentPreview({ document: doc, settings, marginTop, showHeader = true }: Props) {
    const d = doc.data?.template_id ? fillTemplate(doc.data) : doc.data || {};

    const renderBody = () => {
        if (doc.type === 'كتاب_رسمي' || doc.type === 'كتاب_توصية') {
            return (
                <>
                    {(d.to_title || d.to_name) && (
                        <div className="mb-4">
                            <div className="font-semibold">إلى / {d.to_title || ''}</div>
                            {d.to_name && <div className="font-bold text-base">{d.to_name} المحترم</div>}
                        </div>
                    )}
                    {d.subject && (
                        <div className="mb-4 font-semibold">م / {d.subject}</div>
                    )}
                    <div className="text-muted-foreground text-sm mb-3">تحية طيبة وبعد...</div>
                    <div className="whitespace-pre-wrap leading-relaxed">{d.body}</div>
                    {d.copies && (
                        <div className="mt-6 text-sm text-muted-foreground">
                            <div className="font-semibold mb-1">نسخة منه:</div>
                            <div className="whitespace-pre-wrap">{d.copies}</div>
                        </div>
                    )}
                </>
            );
        }

        if (doc.type === 'طلب_مواطن') {
            return (
                <>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2 mb-4 text-sm">
                        {d.requester_name && <div><span className="text-muted-foreground">الاسم: </span>{d.requester_name}</div>}
                        {d.requester_id && <div><span className="text-muted-foreground">رقم الهوية: </span>{d.requester_id}</div>}
                        {d.requester_phone && <div><span className="text-muted-foreground">الهاتف: </span>{d.requester_phone}</div>}
                        {d.request_type && <div><span className="text-muted-foreground">نوع الطلب: </span>{d.request_type}</div>}
                    </div>
                    <div className="font-semibold mb-2">تفاصيل الطلب:</div>
                    <div className="whitespace-pre-wrap leading-relaxed">{d.body}</div>
                </>
            );
        }

        if (doc.type === 'نموذج_شكوى') {
            return (
                <>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2 mb-4 text-sm">
                        {d.complainant_name && <div><span className="text-muted-foreground">اسم الشاكي: </span>{d.complainant_name}</div>}
                        {d.complainant_id && <div><span className="text-muted-foreground">رقم الهوية: </span>{d.complainant_id}</div>}
                        {d.complainant_phone && <div><span className="text-muted-foreground">الهاتف: </span>{d.complainant_phone}</div>}
                        {d.against && <div><span className="text-muted-foreground">المُشكى منه: </span>{d.against}</div>}
                    </div>
                    <div className="font-semibold mb-2">تفاصيل الشكوى:</div>
                    <div className="whitespace-pre-wrap leading-relaxed">{d.body}</div>
                </>
            );
        }

        if (doc.type === 'دعوة_اجتماع') {
            return (
                <>
                    <div className="text-muted-foreground text-sm mb-4">تحية طيبة وبعد...</div>
                    <p className="mb-4">يسعدنا دعوتكم لحضور الاجتماع وفق التفاصيل التالية:</p>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2 mb-4 text-sm bg-muted/40 p-3 rounded">
                        {d.meeting_date && <div><span className="text-muted-foreground">التاريخ: </span><strong>{d.meeting_date}</strong></div>}
                        {d.meeting_time && <div><span className="text-muted-foreground">الوقت: </span><strong>{d.meeting_time}</strong></div>}
                        {d.meeting_location && <div className="col-span-2"><span className="text-muted-foreground">المكان: </span><strong>{d.meeting_location}</strong></div>}
                    </div>
                    {d.agenda && (
                        <div className="mb-4">
                            <div className="font-semibold mb-1">جدول الأعمال:</div>
                            <div className="whitespace-pre-wrap text-sm">{d.agenda}</div>
                        </div>
                    )}
                    {d.body && <div className="whitespace-pre-wrap text-sm">{d.body}</div>}
                </>
            );
        }

        if (doc.type === 'حضور_ومشاركة') {
            return (
                <>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2 mb-4 text-sm">
                        {d.event_name && <div><span className="text-muted-foreground">الفعالية: </span><strong>{d.event_name}</strong></div>}
                        {d.event_date && <div><span className="text-muted-foreground">التاريخ: </span>{d.event_date}</div>}
                        {d.event_location && <div><span className="text-muted-foreground">المكان: </span>{d.event_location}</div>}
                    </div>
                    {d.attendees && (
                        <div className="mb-4">
                            <div className="font-semibold mb-2">قائمة الحضور:</div>
                            <div className="border rounded divide-y text-sm">
                                {d.attendees.split('\n').filter(Boolean).map((line, i) => (
                                    <div key={i} className="px-3 py-1.5 flex justify-between">
                                        <span>{i + 1}. {line.split('—')[0]?.trim()}</span>
                                        <span className="text-muted-foreground">{line.split('—')[1]?.trim()}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    {d.body && <div className="whitespace-pre-wrap text-sm mt-2">{d.body}</div>}
                </>
            );
        }

        return <div className="whitespace-pre-wrap">{d.body}</div>;
    };

    return (
        <div
            className="official-doc bg-white text-black text-sm leading-relaxed"
            style={{ direction: 'rtl', paddingTop: marginTop ? `${marginTop}mm` : undefined }}
        >
            {showHeader && <HeaderLine settings={settings} />}
            <DocMeta doc={doc} />

            <div className="min-h-[200px]">
                {renderBody()}
            </div>

            {/* Signature area */}
            <div className="mt-10 flex justify-between items-end">
                <div className="text-center min-w-[180px]">
                    <div className="border-t border-foreground/30 pt-2 text-sm">
                        <div className="font-semibold">{settings.mp_name_ar}</div>
                        <div className="text-muted-foreground text-xs">{settings.mp_title_ar}</div>
                        {settings.committee_ar && <div className="text-xs text-muted-foreground">{settings.committee_ar}</div>}
                    </div>
                </div>
                <div className="w-20 h-20 border border-dashed border-foreground/20 rounded-full flex items-center justify-center text-xs text-muted-foreground">
                    الختم
                </div>
            </div>

            {showHeader && <Footer settings={settings} />}
        </div>
    );
}
