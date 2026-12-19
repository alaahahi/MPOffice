import { type Document, type OfficeSetting } from '@/types';
import { Head } from '@inertiajs/react';
import DocumentPreview from '@/components/document-preview';
import { useEffect, useState } from 'react';

export default function DocumentPrint({
    document: doc,
    settings,
    printMarginTop,
}: {
    document: Document;
    settings: OfficeSetting;
    printMarginTop: number;
}) {
    const [margin, setMargin] = useState(printMarginTop);
    const [showHeader, setShowHeader] = useState(false);

    useEffect(() => {
        // Auto-print on load, once the logo and signature images are there.
        let cancelled = false;
        const timer = setTimeout(async () => {
            await Promise.all(Array.from(document.images, (image) => image.decode().catch(() => {})));
            if (!cancelled) window.print();
        }, 400);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, []);

    return (
        <>
            <Head title={`طباعة: ${doc.title}`} />

            {/* Print controls — hidden during actual print */}
            <div className="no-print fixed bottom-4 left-1/2 -translate-x-1/2 bg-card border rounded-xl shadow-lg px-4 py-3 flex items-center gap-4 z-50 text-sm">
                <div className="flex items-center gap-2">
                    <label htmlFor="margin" className="text-muted-foreground">المسافة (mm):</label>
                    <input
                        id="margin"
                        type="number"
                        value={margin}
                        onChange={e => setMargin(Number(e.target.value))}
                        className="w-16 border rounded px-2 py-1 text-center"
                        min={0}
                        max={200}
                    />
                </div>
                {settings.preprinted_paper !== '1' && (
                <label className="flex items-center gap-2 cursor-pointer select-none text-muted-foreground">
                    <input
                        type="checkbox"
                        checked={showHeader}
                        onChange={e => {
                            setShowHeader(e.target.checked);
                            // The top space is for pre-printed paper: not needed when we print the header ourselves.
                            setMargin(e.target.checked ? 0 : printMarginTop);
                        }}
                        className="rounded"
                    />
                    إظهار الهيدر
                </label>
                )}
                <button
                    onClick={() => window.print()}
                    className="bg-primary text-primary-foreground px-4 py-1.5 rounded-lg font-medium"
                >
                    طباعة
                </button>
                <button
                    onClick={() => window.close()}
                    className="text-muted-foreground hover:text-foreground"
                >
                    إغلاق
                </button>
            </div>

            {/* The printable document */}
            <div
                className="p-8 bg-white min-h-screen"
                style={{ direction: 'rtl', fontFamily: 'Cairo, sans-serif' }}
            >
                <DocumentPreview
                    document={doc}
                    settings={settings}
                    marginTop={margin}
                    showHeader={showHeader}
                    fullPage
                />
            </div>
        </>
    );
}
