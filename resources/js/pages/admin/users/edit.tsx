import AppLayout from '@/layouts/app-layout';
import { type User } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function AdminUserEdit({ user }: { user: User }) {
    const { data, setData, put, errors, processing } = useForm({
        name: user.name,
        email: user.email,
        password: '',
        role: user.role,
    });

    function submit(e: React.FormEvent) {
        e.preventDefault();
        put(route('admin.users.update', user.id));
    }

    return (
        <AppLayout breadcrumbs={[
            { title: 'الإدارة', href: route('admin.dashboard') },
            { title: 'المستخدمون', href: route('admin.users.index') },
            { title: 'تعديل', href: '#' },
        ]}>
            <Head title={`تعديل: ${user.name}`} />
            <div className="mx-auto w-full max-w-3xl p-4 md:p-6">
                <h1 className="text-2xl font-bold text-primary mb-6">تعديل المستخدم</h1>
                <div className="bg-card border rounded-xl p-6">
                    <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label>الاسم الكامل *</Label>
                            <Input value={data.name} onChange={e => setData('name', e.target.value)} />
                            {errors.name && <p className="text-destructive text-xs">{errors.name}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label>البريد الإلكتروني *</Label>
                            <Input type="email" value={data.email} onChange={e => setData('email', e.target.value)} />
                            {errors.email && <p className="text-destructive text-xs">{errors.email}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label>كلمة مرور جديدة (اتركها فارغة للإبقاء)</Label>
                            <Input type="password" value={data.password} onChange={e => setData('password', e.target.value)} />
                            {errors.password && <p className="text-destructive text-xs">{errors.password}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label>الدور</Label>
                            <select
                                value={data.role}
                                onChange={e => setData('role', e.target.value as 'admin' | 'user')}
                                className="border-input bg-background h-10 w-full rounded-lg border px-3 text-sm"
                            >
                                <option value="user">مستخدم</option>
                                <option value="admin">مدير</option>
                            </select>
                            {errors.role && <p className="text-destructive text-xs">{errors.role}</p>}
                        </div>
                        <Button type="submit" disabled={processing} className="w-full md:col-span-2">
                            حفظ التغييرات
                        </Button>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
