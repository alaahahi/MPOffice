import SignatureImage from '@/components/signature-image';
import AppLayout from '@/layouts/app-layout';
import { type OfficeSetting } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type LucideIcon, Save, Building2, User, Phone, Printer, ImageIcon } from 'lucide-react';
import { useRef, useState } from 'react';

function Section({
    icon: Icon, title, children,
}: {
    icon: LucideIcon; title: string; children: React.ReactNode;
}) {
    return (
        <div className="rounded-2xl border bg-card overflow-hidden">
            <div className="flex items-center gap-3 border-b bg-muted/30 px-6 py-4">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10">
                    <Icon className="size-4 text-primary" />
                </div>
                <h2 className="font-bold">{title}</h2>
            </div>
            <div className="p-6">{children}</div>
        </div>
    );
}

export default function AdminSettings({ settings }: { settings: OfficeSetting }) {
    const { data, setData, post, errors, processing, recentlySuccessful } = useForm<Record<string, string | File | null>>({ ...settings, logo: null, signature: null, remove_signature: '', letterhead: null, remove_letterhead: '' });
    const logoRef = useRef<HTMLInputElement>(null);
    const [logoPreview, setLogoPreview] = useState<string | null>(settings.logo_path ? `/storage/${settings.logo_path}` : null);

    function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        setData('logo', file);
        setLogoPreview(URL.createObjectURL(file));
    }

    const signatureRef = useRef<HTMLInputElement>(null);
    const [signaturePreview, setSignaturePreview] = useState<string | null>(
        settings.signature_path ? `/storage/${settings.signature_path}` : null,
    );

    function handleSignatureChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        setData((current) => ({ ...current, signature: file, remove_signature: '' }));
        setSignaturePreview(URL.createObjectURL(file));
    }

    function removeSignature() {
        setData((current) => ({ ...current, signature: null, remove_signature: '1' }));
        setSignaturePreview(null);
        if (signatureRef.current) signatureRef.current.value = '';
    }

    const letterheadRef = useRef<HTMLInputElement>(null);
    const [letterheadPreview, setLetterheadPreview] = useState<string | null>(
        settings.letterhead_path ? `/storage/${settings.letterhead_path}` : null,
    );

    function handleLetterheadChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        setData((current) => ({ ...current, letterhead: file, remove_letterhead: '' }));
        setLetterheadPreview(URL.createObjectURL(file));
    }

    function removeLetterhead() {
        setData((current) => ({ ...current, letterhead: null, remove_letterhead: '1' }));
        setLetterheadPreview(null);
        if (letterheadRef.current) letterheadRef.current.value = '';
    }

    function submit(e: React.FormEvent) {
        e.preventDefault();
        post(route('admin.settings.update'), { forceFormData: true });
    }

    // Called, not rendered as {field({  })}: see Section above.
    function field({
        label, name, type = 'text', placeholder = '', hint,
    }: {
        label: string; name: keyof OfficeSetting; type?: string; placeholder?: string; hint?: string;
    }) {
        return (
            <div className="space-y-1.5">
                <Label htmlFor={name} className="text-sm font-semibold">{label}</Label>
                <Input
                    id={name}
                    type={type}
                    value={(data[name] as string | null) ?? ''}
                    onChange={e => setData(name, e.target.value)}
                    placeholder={placeholder}
                    className={`h-10 ${errors[name] ? 'border-destructive' : ''}`}
                />
                {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
                {errors[name] && <p className="text-destructive text-xs">{errors[name]}</p>}
            </div>
        );
    }

    return (
        <AppLayout breadcrumbs={[
            { title: 'الإدارة', href: route('admin.dashboard') },
            { title: 'إعدادات المكتب', href: '#' },
        ]}>
            <Head title="إعدادات المكتب" />
            <div className="p-6">

                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-black">إعدادات المكتب</h1>
                        <p className="text-muted-foreground text-sm mt-1">
                            هذه البيانات تظهر في رأس المستندات الرسمية المطبوعة
                        </p>
                    </div>
                    <Button onClick={submit} disabled={processing} className="gap-2">
                        <Save className="size-4" />
                        {processing ? 'جارٍ الحفظ...' : 'حفظ الإعدادات'}
                    </Button>
                </div>

                <form onSubmit={submit} className="space-y-5">

                    {/* Logo */}
                    <Section icon={ImageIcon} title="شعار المكتب">
                        <div className="flex items-center gap-6">
                            <div className="size-24 rounded-xl border-2 border-dashed border-muted-foreground/30 flex items-center justify-center overflow-hidden bg-muted/20 shrink-0">
                                {logoPreview ? (
                                    <img src={logoPreview} alt="اللوجو" className="w-full h-full object-contain p-1" />
                                ) : (
                                    <span className="text-xs text-muted-foreground text-center px-2">لا يوجد شعار</span>
                                )}
                            </div>
                            <div className="space-y-2">
                                <input ref={logoRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleLogoChange} />
                                <Button type="button" variant="outline" size="sm" onClick={() => logoRef.current?.click()}>
                                    <ImageIcon className="size-4 me-2" /> رفع شعار جديد
                                </Button>
                                <p className="text-xs text-muted-foreground">
                                    PNG أو JPG، يظهر في رأس المستندات الرسمية بدل دائرة الشعار
                                </p>
                            </div>
                        </div>
                    </Section>

                    {/* Office name */}
                    <Section icon={Building2} title="اسم المكتب">
                        <div className="grid md:grid-cols-2 gap-5">
                            {field({ label: 'اسم المكتب بالعربية', name: 'office_name_ar', placeholder: 'مجلس النواب — مجلس الأ...' })}
                            {field({ label: 'Office Name in English', name: 'office_name_en', placeholder: 'Council of Representatives...' })}
                        </div>
                    </Section>

                    {/* MP info */}
                    <Section icon={User} title="معلومات النائب">
                        <div className="grid md:grid-cols-2 gap-5">
                            {field({ label: 'اسم النائب بالعربية', name: 'mp_name_ar' })}
                            {field({ label: 'MP Name in English', name: 'mp_name_en' })}
                            {field({ label: 'اللقب بالعربية', name: 'mp_title_ar', placeholder: 'النائب' })}
                            {field({ label: 'Title in English', name: 'mp_title_en', placeholder: 'Member of Parliament' })}
                            {field({ label: 'اللجنة بالعربية', name: 'committee_ar' })}
                            {field({ label: 'Committee in English', name: 'committee_en' })}
                        </div>

                        <div className="mt-6 flex items-center gap-6 border-t pt-5">
                            <div className="h-24 w-48 rounded-xl border-2 border-dashed border-muted-foreground/30 flex items-center justify-center overflow-hidden bg-white shrink-0">
                                {signaturePreview ? (
                                    <SignatureImage src={signaturePreview} alt="صورة اسم النائب" gold={data.signature_gold !== '0'} className="w-full h-full object-contain p-1" />
                                ) : (
                                    <span className="text-xs text-muted-foreground text-center px-2">يظهر الاسم كتابةً</span>
                                )}
                            </div>
                            <div className="space-y-2">
                                <input id="signature" ref={signatureRef} type="file" accept="image/png" className="hidden" onChange={handleSignatureChange} />
                                <div className="flex flex-wrap gap-2">
                                    <Button type="button" variant="outline" size="sm" onClick={() => signatureRef.current?.click()}>
                                        <ImageIcon className="size-4 me-2" /> رفع صورة PNG
                                    </Button>
                                    {signaturePreview && (
                                        <Button type="button" variant="ghost" size="sm" onClick={removeSignature}>
                                            إزالة الصورة
                                        </Button>
                                    )}
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    اختياري: توقيع أو اسم النائب كصورة PNG، تظهر أسفل يسار الكتاب بدل الاسم المكتوب
                                </p>
                                {errors.signature && <p className="text-destructive text-xs">{errors.signature}</p>}
                                <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                                    <input
                                        type="checkbox"
                                        className="size-4"
                                        checked={data.signature_gold !== '0'}
                                        onChange={(e) => setData('signature_gold', e.target.checked ? '1' : '0')}
                                    />
                                    اعرضها باللون الذهبي
                                </label>
                                <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                                    <input
                                        type="checkbox"
                                        className="size-4"
                                        checked={data.signature_print !== '0'}
                                        onChange={(e) => setData('signature_print', e.target.checked ? '1' : '0')}
                                    />
                                    اطبع اسم النائب على الورق
                                </label>
                            </div>
                        </div>
                    </Section>

                    {/* Contact */}
                    <Section icon={Phone} title="معلومات الاتصال">
                        <div className="grid md:grid-cols-3 gap-5">
                            {field({ label: 'رقم الهاتف', name: 'phone', type: 'tel', placeholder: '+964 ...' })}
                            {field({ label: 'البريد الإلكتروني', name: 'email', type: 'email', placeholder: 'office@...' })}
                            {field({ label: 'العنوان', name: 'address', placeholder: 'بغداد — مجمع مجلس النواب' })}
                        </div>
                    </Section>

                    {/* Print */}
                    <Section icon={Printer} title="إعدادات الطباعة">
                        <div className="max-w-xs">
                            {field({ label: 'المسافة من الأعلى (mm)', name: 'print_margin_top', type: 'number', placeholder: '55', hint: 'المسافة من أعلى الصفحة عند الطباعة على ورق الترويسة الجاهزة' })}
                        </div>
                        <label className="mt-5 flex cursor-pointer items-start gap-3">
                            <input
                                type="checkbox"
                                className="mt-1 size-4"
                                checked={data.preprinted_paper === '1'}
                                onChange={(e) => setData('preprinted_paper', e.target.checked ? '1' : '0')}
                            />
                            <span>
                                <span className="block text-sm font-semibold">ورقنا مروّس جاهز، لا تطبع الترويسة</span>
                                <span className="text-muted-foreground block text-xs">
                                    تختفي الترويسة والتذييل ودائرة الختم من كل الكتب، لأنها موجودة على الورق
                                </span>
                            </span>
                        </label>
                        <div className="mt-6 flex items-center gap-6 border-t pt-5">
                            <div className="flex h-40 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-muted-foreground/30 bg-white">
                                {letterheadPreview ? (
                                    <img src={letterheadPreview} alt="صورة الورقة المروّسة" className="h-full w-full object-contain" />
                                ) : (
                                    <span className="px-2 text-center text-xs text-muted-foreground">لا توجد صورة</span>
                                )}
                            </div>
                            <div className="space-y-2">
                                <span className="block text-sm font-semibold">صورة الورقة المروّسة (A4 كاملة وفارغة)</span>
                                <input id="letterhead" ref={letterheadRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={handleLetterheadChange} />
                                <div className="flex flex-wrap gap-2">
                                    <Button type="button" variant="outline" size="sm" onClick={() => letterheadRef.current?.click()}>
                                        <ImageIcon className="size-4 me-2" /> رفع صورة الورقة
                                    </Button>
                                    {letterheadPreview && (
                                        <Button type="button" variant="ghost" size="sm" onClick={removeLetterhead}>
                                            إزالة
                                        </Button>
                                    )}
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    تظهر خلف الكتاب في «حفظ PDF» فقط، ولا تُطبع على الورق الجاهز
                                </p>
                                {errors.letterhead && <p className="text-destructive text-xs">{errors.letterhead}</p>}
                            </div>
                        </div>
                    </Section>

                    <div className="flex items-center gap-3 pt-2">
                        <Button type="submit" disabled={processing} size="lg" className="gap-2">
                            <Save className="size-4" />
                            {processing ? 'جارٍ الحفظ...' : 'حفظ الإعدادات'}
                        </Button>
                        {recentlySuccessful && (
                            <span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                                <span className="size-2 rounded-full bg-emerald-500" />
                                تم الحفظ بنجاح
                            </span>
                        )}
                    </div>

                </form>
            </div>
        </AppLayout>
    );
}
