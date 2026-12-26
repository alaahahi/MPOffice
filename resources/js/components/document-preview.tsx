import QrCode from '@/components/qr-code';
import { letterParts } from '@/lib/letter';
import { parseFormats, rebase, segments, type Formats } from '@/lib/rich-text';
import { fillTemplate } from '@/lib/template';
import SignatureImage from '@/components/signature-image';
import { cn, paperDate } from '@/lib/utils';
import { type Document, type OfficeSetting } from '@/types';

interface Props {
    document: Document;
    settings: OfficeSetting;
    marginTop?: number;
    showHeader?: boolean;
    /** Printing: fill the sheet, so the copies list sits at its foot. */
    fullPage?: boolean;
    /** No white of its own, to lie over a picture of the paper. */
    transparent?: boolean;
    /** Leaves the MP's name out, keeping its place. */
    hideName?: boolean;
}

/** One line or block of the letter, with whatever formatting was given to it. */
function Part({ id, text, formats, className, testId }: { id: string; text: string; formats: Formats; className?: string; testId?: string }) {
    if (!text) return null;
    const format = rebase(formats[id], text);

    return (
        <div data-part={id} data-testid={testId} className={className} style={{ textAlign: format.align }}>
            {segments(format).map(({ text: words, style }, i) => (
                <span
                    key={i}
                    style={{
                        fontWeight: style.bold === undefined ? undefined : style.bold ? 700 : 400,
                        fontStyle: style.italic ? 'italic' : undefined,
                        textDecoration: style.underline ? 'underline' : undefined,
                        fontSize: style.size,
                    }}
                >
                    {words}
                </span>
            ))}
        </div>
    );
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
    // A stored but empty date means "leave it blank"; documents without one show the day they were made.
    const date = doc.data && 'date' in doc.data ? doc.data.date : new Date(doc.created_at).toLocaleDateString('ar-IQ');

    return (
        // Left side of the page, the number above the date.
        <div className="mb-4 flex justify-end text-sm">
            <div className="text-right">
                {/* A blank value keeps its space, so it can be written by hand. */}
                <div data-testid="doc-number">
                    العدد: <strong className="inline-block min-w-32">{doc.doc_number}</strong>
                </div>
                <div data-testid="doc-date">
                    التاريخ: <span className="inline-block min-w-32">{paperDate(date ?? '')}</span>
                </div>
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

export default function DocumentPreview({ document: doc, settings, marginTop, showHeader = true, fullPage = false, transparent = false, hideName = false }: Props) {
    const d = doc.data?.template_id ? fillTemplate(doc.data) : doc.data || {};
    const preprinted = settings.preprinted_paper === '1';
    const letterhead = showHeader && !preprinted;
    const isLetter = doc.type === 'كتاب_رسمي' || doc.type === 'كتاب_توصية';
    const parts = letterParts(doc.data || {});
    const formats = parseFormats(doc.data?.formats);
    const part = (id: string, className?: string, testId?: string) => (
        <Part id={id} text={parts[id]} formats={formats} className={className} testId={testId} />
    );
    const copies = isLetter ? (d.copies ?? '').split('\n').map((line) => line.trim()).filter(Boolean) : [];

    const renderBody = () => {
        if (doc.type === 'كتاب_رسمي' || doc.type === 'كتاب_توصية') {
            return (
                <>
                    {(parts.to || parts.to_name) && (
                        <div className="mb-4 text-center" data-testid="doc-to">
                            {part('to', 'font-semibold')}
                            {part('to_name', 'font-bold text-base')}
                        </div>
                    )}
                    {part('subject', 'mb-4 text-center font-semibold', 'doc-subject')}
                    {part('greeting', 'mb-3', 'doc-greeting')}
                    {part('body', 'whitespace-pre-wrap leading-relaxed')}
                    {part('closing', 'mt-6 text-center font-semibold', 'doc-closing')}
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
            className={cn('official-doc flex flex-col text-black text-sm leading-relaxed', !transparent && 'bg-white')}
            style={{
                direction: 'rtl',
                paddingTop: marginTop ? `${marginTop}mm` : undefined,
                // A4 less the page padding, and clear of the footer already on the paper.
                minHeight: fullPage ? 'calc(295mm - 64px)' : undefined,
                paddingBottom: fullPage && preprinted ? '18mm' : undefined,
            }}
        >
            {letterhead && <HeaderLine settings={settings} />}
            <DocMeta doc={doc} />

            <div className="min-h-[200px]">
                {renderBody()}
            </div>

            {/* Signature area: the stamp on the right, the MP on the left (the page is right-to-left). */}
            <div className="mt-10 flex justify-between items-end">
                {!preprinted && (
                    <div className="w-20 h-20 border border-dashed border-foreground/20 rounded-full flex items-center justify-center text-xs text-muted-foreground">
                        الختم
                    </div>
                )}
                <div className={cn('text-center min-w-[180px]', preprinted && 'ms-auto me-12', hideName && 'invisible')} data-testid="doc-signature">
                    {settings.signature_path ? (
                        // An uploaded image stands in for the typed name.
                        <SignatureImage
                            src={`/storage/${settings.signature_path}`}
                            alt={settings.mp_name_ar}
                            gold={settings.signature_gold !== '0'}
                            className="mx-auto max-h-36 max-w-[240px] object-contain"
                        />
                    ) : (
                        <div className="border-t border-foreground/30 pt-2 text-sm">
                            <div className="font-semibold">{settings.mp_name_ar}</div>
                            <div className="text-muted-foreground text-xs">{settings.mp_title_ar}</div>
                            {settings.committee_ar && <div className="text-xs text-muted-foreground">{settings.committee_ar}</div>}
                        </div>
                    )}
                </div>
            </div>

            {/* At the foot of the page, on the right. */}
            <div className="mt-auto">
                {/* Copies on the right, the letter's code on the left. */}
                <div className="flex items-end justify-between gap-6 pt-8">
                    <div>
                        {copies.length > 0 && (
                            <div className="text-sm" data-testid="doc-copies">
                                <div className="mb-1 font-semibold">نسخة منه إلى:</div>
                                <ul className="list-disc ps-5">
                                    {copies.map((line, i) => (
                                        <li key={i}>
                                            <Part id={`copy:${line}`} text={line} formats={formats} />
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                    {doc.qr_token && <QrCode value={route('documents.scan', doc.qr_token)} className="size-20 shrink-0" />}
                </div>
                {letterhead && <Footer settings={settings} />}
            </div>
        </div>
    );
}
