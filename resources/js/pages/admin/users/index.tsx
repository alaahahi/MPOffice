import AppLayout from '@/layouts/app-layout';
import { type User, type PaginatedData } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { UserPlus, Pencil, Trash2 } from 'lucide-react';

export default function AdminUsersIndex({ users }: { users: PaginatedData<User & { documents_count: number }> }) {
    function destroy(id: number) {
        if (confirm('حذف هذا المستخدم؟')) {
            router.delete(route('admin.users.destroy', id));
        }
    }

    return (
        <AppLayout breadcrumbs={[
            { title: 'الإدارة', href: route('admin.dashboard') },
            { title: 'المستخدمون', href: '#' },
        ]}>
            <Head title="المستخدمون" />
            <div className="w-full p-4 md:p-6">
                <div className="flex items-center justify-between mb-6">
                    <h1 className="text-2xl font-bold text-primary">المستخدمون</h1>
                    <Button asChild>
                        <Link href={route('admin.users.create')}>
                            <UserPlus className="size-4 me-2" /> إضافة مستخدم
                        </Link>
                    </Button>
                </div>

                <div className="bg-card overflow-x-auto rounded-2xl border shadow-sm">
                    <table className="w-full text-center text-sm [&_td]:align-middle [&_th]:text-center">
                        <thead className="bg-muted/40 border-b">
                            <tr>
                                <th className="p-4">الاسم</th>
                                <th className="p-4">البريد</th>
                                <th className="p-4">الدور</th>
                                <th className="p-4">المستندات</th>
                                <th className="p-4">تاريخ الانضمام</th>
                                <th className="p-4"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.data.map((user) => (
                                <tr key={user.id} className="border-t hover:bg-muted/20">
                                    <td className="p-4 font-medium">{user.name}</td>
                                    <td className="p-4 text-muted-foreground">{user.email}</td>
                                    <td className="p-4">
                                        <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                                            {user.role === 'admin' ? 'مدير' : 'مستخدم'}
                                        </Badge>
                                    </td>
                                    <td className="p-4 text-center">{user.documents_count}</td>
                                    <td className="p-4 text-muted-foreground">
                                        {new Date(user.created_at).toLocaleDateString('ar-IQ')}
                                    </td>
                                    <td className="p-4">
                                        <div className="flex gap-1 justify-center">
                                            <Button size="icon" variant="ghost" asChild>
                                                <Link href={route('admin.users.edit', user.id)}><Pencil className="size-4" /></Link>
                                            </Button>
                                            <Button
                                                size="icon" variant="ghost"
                                                className="text-destructive hover:text-destructive"
                                                onClick={() => destroy(user.id)}
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </AppLayout>
    );
}
