import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { router, usePage } from '@inertiajs/react';
import { BookmarkPlus } from 'lucide-react';
import { useState } from 'react';
import { type SharedData } from '@/types';

/** Keeps the wording of the letter being written, to start the next one from it. Admins only. */
export default function SaveAsTemplate({ data, suggestedName }: { data: Record<string, string>; suggestedName: string }) {
    const { auth } = usePage<SharedData>().props;
    const [open, setOpen] = useState(false);
    const [name, setName] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    if (auth.user.role !== 'admin') return null;

    function save() {
        router.post(
            route('admin.templates.store'),
            { name, to_title: data.to_title ?? '', subject: data.subject ?? '', body: data.body ?? '' },
            {
                preserveState: true,
                preserveScroll: true,
                onStart: () => setSaving(true),
                onFinish: () => setSaving(false),
                onError: (errors) => setError(Object.values(errors)[0] ?? ''),
                onSuccess: () => setOpen(false),
            },
        );
    }

    if (!open) {
        return (
            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                    setName(suggestedName.slice(0, 100));
                    setError('');
                    setOpen(true);
                }}
            >
                <BookmarkPlus className="me-2 size-4" />
                حفظ كقالب
            </Button>
        );
    }

    return (
        <div className="bg-muted/30 space-y-2 rounded-lg border p-3">
            <Label htmlFor="new-template-name">اسم القالب</Label>
            <div className="flex flex-wrap gap-2">
                <Input
                    id="new-template-name"
                    value={name}
                    autoFocus
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            save();
                        }
                    }}
                    className="min-w-48 flex-1"
                />
                <Button type="button" onClick={save} disabled={saving}>
                    حفظ القالب
                </Button>
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                    إلغاء
                </Button>
            </div>
            <p className="text-muted-foreground text-xs">يُحفظ المقام والموضوع ونص الرسالة، وتقدر تعدلها في كل كتاب جديد.</p>
            {error && <p className="text-destructive text-xs">{error}</p>}
        </div>
    );
}
