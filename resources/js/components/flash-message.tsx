import { router, usePage } from '@inertiajs/react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { useEffect, useState } from 'react';

type Flash = { success?: string | null; error?: string | null };

export default function FlashMessage() {
    const initial = usePage<{ flash?: Flash }>().props.flash;
    const [flash, setFlash] = useState(initial);

    // Listening to each visit, so that the same message shows again the second time.
    useEffect(() => router.on('success', (event) => setFlash((event.detail.page.props as { flash?: Flash }).flash)), []);

    useEffect(() => {
        const timer = setTimeout(() => setFlash(undefined), 5000);
        return () => clearTimeout(timer);
    }, [flash]);

    const message = flash?.error || flash?.success;
    if (!message) return null;

    const Icon = flash?.error ? CircleAlert : CircleCheck;

    return (
        <div role="status" className="no-print bg-card fixed top-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border px-5 py-3 text-sm font-semibold shadow-xl">
            <Icon className={flash?.error ? 'text-destructive size-4 shrink-0' : 'size-4 shrink-0 text-emerald-600'} />
            {message}
        </div>
    );
}
