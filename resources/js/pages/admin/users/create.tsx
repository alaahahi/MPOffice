import AppLayout from '@/layouts/app-layout';
import { Head, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { clearDraft, discardDraft, loadDraft, onDraftDiscarded, saveDraft } from '@/hooks/use-draft';
import { type SharedData } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

// The password is deliberately left out of the draft: it must never sit in the browser's storage.
type UserDraft = { name: string; email: string; role: 'admin' | 'user' };

const emptyForm = { name: '', email: '', password: '', role: 'user' as 'admin' | 'user' };

export default function AdminUserCreate() {
    const userId = usePage<SharedData>().props.auth.user.id;
    const [draft] = useState(() => loadDraft<UserDraft>(userId, 'user'));
    const { data, setData, post, errors, processing } = useForm({ ...emptyForm, ...draft?.data });

    useEffect(() => {
        if (data.name.trim() || data.email.trim()) saveDraft(userId, 'user', { name: data.name, email: data.email, role: data.role });
        else clearDraft(userId, 'user');
    }, [data.name, data.email, data.role, userId]);

    useEffect(() => onDraftDiscarded((key) => key === 'user' && setData(emptyForm)), [setData]);

    function submit(e: React.FormEvent) {
        e.preventDefault();
        post(route('admin.users.store'), { onSuccess: () => clearDraft(userId, 'user') });
    }

    return (
        <AppLayout breadcrumbs={[
            { title: 'الإدارة', href: route('admin.dashboard') },
            { title: 'المستخدمون', href: route('admin.users.index') },
            { title: 'إضافة مستخدم', href: '#' },
        ]}>
            <Head title="إضافة مستخدم" />
            <div className="mx-auto w-full max-w-3xl p-4 md:p-6">
                <h1 className="text-2xl font-bold text-primary mb-6">إضافة مستخدم جديد</h1>
                <div className="bg-card border rounded-xl p-6">
                    <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="name">الاسم الكامل *</Label>
                            <Input id="name" value={data.name} onChange={e => setData('name', e.target.value)} />
                            {errors.name && <p className="text-destructive text-xs">{errors.name}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="email">البريد الإلكتروني *</Label>
                            <Input id="email" type="email" value={data.email} onChange={e => setData('email', e.target.value)} />
                            {errors.email && <p className="text-destructive text-xs">{errors.email}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="password">كلمة المرور *</Label>
                            <Input id="password" type="password" value={data.password} onChange={e => setData('password', e.target.value)} />
                            {errors.password && <p className="text-destructive text-xs">{errors.password}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="role">الدور</Label>
                            <select id="role"
                                value={data.role}
                                onChange={e => setData('role', e.target.value as 'admin' | 'user')}
                                className="border-input bg-background h-10 w-full rounded-lg border px-3 text-sm"
                            >
                                <option value="user">مستخدم</option>
                                <option value="admin">مدير</option>
                            </select>
                        </div>
                        <div className="flex gap-2 md:col-span-2">
                            <Button type="submit" disabled={processing} className="flex-1">
                                إضافة المستخدم
                            </Button>
                            <Button type="button" variant="outline" onClick={() => discardDraft(userId, 'user')}>
                                تفريغ
                            </Button>
                        </div>
                        <p className="text-muted-foreground text-xs md:col-span-2">الاسم والبريد والدور تُحفظ كمسودة، وكلمة المرور لا تُحفظ.</p>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
