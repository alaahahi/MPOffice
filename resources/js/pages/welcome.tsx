import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';

export default function Welcome() {
    const { auth } = usePage<SharedData>().props;

    return (
        <>
            <Head title="MPOffice — نظام إدارة المستندات" />
            <div
                className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground"
                dir="rtl"
                style={{ fontFamily: 'Cairo, sans-serif' }}
            >
                <div className="w-full max-w-sm space-y-8 text-center px-6">
                    {/* Logo / icon */}
                    <div className="flex flex-col items-center gap-3">
                        <div className="size-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                            <svg className="size-9 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                                    d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                            </svg>
                        </div>
                        <div>
                            <h1 className="text-2xl font-black tracking-tight">MPOffice</h1>
                            <p className="text-muted-foreground text-sm mt-0.5">نظام إدارة المستندات الرسمية</p>
                        </div>
                    </div>

                    {/* CTA */}
                    {auth.user ? (
                        <div className="space-y-3">
                            <Link
                                href={route('dashboard')}
                                className="block w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground hover:bg-primary/90 transition-colors"
                            >
                                الذهاب إلى لوحة التحكم
                            </Link>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <Link
                                href={route('login')}
                                className="block w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground hover:bg-primary/90 transition-colors"
                            >
                                تسجيل الدخول
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
