import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Sidebar, SidebarContent, SidebarHeader, useSidebar } from '@/components/ui/sidebar';
import { UserMenuContent } from '@/components/user-menu-content';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Activity, Bell, ChartColumn, FilePlus, Files, FileText, LayoutTemplate, Moon, PanelRight, Plus, ScrollText, Search, Server, Settings, Star, Sun, Users, ScanLine } from 'lucide-react';
import { useState } from 'react';

interface SidebarData {
    drafts: number;
    submitted_pct: number;
    team: string[];
}

const initials = (name: string) =>
    name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join(' ');

const iconButton =
    'relative flex size-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 transition-colors hover:bg-white/15';

export function AppSidebar() {
    const page = usePage<SharedData>();
    const { auth } = page.props;
    const sidebar = page.props.sidebar as SidebarData;
    const isAdmin = auth.user.role === 'admin';
    const { toggleSidebar } = useSidebar();
    const { updateAppearance } = useAppearance();
    const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));

    function toggleTheme() {
        updateAppearance(isDark ? 'light' : 'dark');
        setIsDark(!isDark);
    }

    const documentsUrl = route(isAdmin ? 'admin.documents.index' : 'documents.index');

    const items = isAdmin
        ? [
              { title: 'مستند جديد', url: route('documents.create'), icon: FilePlus },
              { title: 'كل المستندات', url: route('admin.documents.index'), icon: Files },
              { title: 'مستنداتي', url: route('documents.index'), icon: FileText },
              { title: 'السكانر', url: route('scans.index'), icon: ScanLine },
              { title: 'القوالب', url: route('admin.templates.index'), icon: LayoutTemplate },
              { title: 'المستخدمون', url: route('admin.users.index'), icon: Users },
              { title: 'سجل المستندات', url: route('admin.logs.index'), icon: ScrollText },
              { title: 'إعدادات المكتب', url: route('admin.settings.edit'), icon: Settings },
              { title: 'النظام', url: route('admin.system.index'), icon: Server },
              { title: 'الإحصائيات', url: route('admin.dashboard'), icon: ChartColumn },
              // Not an Inertia page, so it opens in its own tab.
              { title: 'المونيتور', url: route('monitor.dashboard'), icon: Activity, newTab: true },
          ]
        : [
              { title: 'مستند جديد', url: route('documents.create'), icon: FilePlus },
              { title: 'مستنداتي', url: route('documents.index'), icon: FileText },
              { title: 'السكانر', url: route('scans.index'), icon: ScanLine },
          ];

    const path = page.url.split('?')[0];
    // The longest matching link wins, so /admin is not lit on every admin page.
    const activeUrl = items
        .map((item) => new URL(item.url, 'http://x').pathname)
        .filter((p) => path === p || path.startsWith(`${p}/`))
        .sort((a, b) => b.length - a.length)[0];

    return (
        <Sidebar collapsible="offcanvas" side="right" className="border-0!">
            <SidebarHeader className="bg-sidebar-shade gap-0 rounded-ee-[28px] px-3 pt-3 pb-5">
                <div className="flex items-center justify-between">
                    <button type="button" onClick={toggleSidebar} className={iconButton} title="طي القائمة">
                        <PanelRight className="size-4" />
                    </button>
                    <div className="flex gap-1.5">
                        <Link href={documentsUrl} className={iconButton} title="بحث في المستندات">
                            <Search className="size-4" />
                        </Link>
                        <button type="button" onClick={toggleTheme} className={iconButton} title={isDark ? 'وضع النهار' : 'وضع الليل'}>
                            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
                        </button>
                        <Link href={isAdmin ? `${documentsUrl}?status=draft` : documentsUrl} className={iconButton} title="مسودات بانتظار الإرسال">
                            <Bell className="size-4" />
                            {sidebar.drafts > 0 && (
                                <span className="bg-gold absolute -top-1.5 -left-1.5 flex min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-[#20302b]">
                                    {sidebar.drafts}
                                </span>
                            )}
                        </Link>
                    </div>
                </div>

                <DropdownMenu>
                    <DropdownMenuTrigger className="mt-3 flex flex-col items-center outline-none">
                        <span
                            className="flex size-20 items-center justify-center rounded-full p-[3px]"
                            style={{ background: `conic-gradient(var(--gold) ${sidebar.submitted_pct}%, rgb(255 255 255 / 0.18) 0)` }}
                        >
                            <span className="bg-sidebar-shade flex size-full items-center justify-center rounded-full p-1">
                                <span className="flex size-full items-center justify-center rounded-full bg-[#e8ddc4] text-lg font-bold text-[#405b53]">
                                    {initials(auth.user.name)}
                                </span>
                            </span>
                        </span>
                        <span className="mt-3 text-base font-bold">{auth.user.name}</span>
                        <span className="text-xs opacity-80">{auth.user.email}</span>
                        <span
                            className="text-gold mt-2 flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold"
                            title="نسبة المستندات المرسلة"
                        >
                            <Star className="size-3" />
                            {isAdmin ? 'مدير' : 'موظف'} · {sidebar.submitted_pct}%
                        </span>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="min-w-56 rounded-lg" align="center">
                        <UserMenuContent user={auth.user} />
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarHeader>

            <SidebarContent className="gap-0 pt-4 pb-5">
                <nav>
                    {items.map((item) => {
                        const active = new URL(item.url, 'http://x').pathname === activeUrl;
                        const NavLink = 'newTab' in item ? 'a' : Link;
                        return (
                            <NavLink
                                key={item.title}
                                href={item.url}
                                target={'newTab' in item ? '_blank' : undefined}
                                className={cn(
                                    'relative mr-2.5 flex h-11.5 items-center gap-3 rounded-r-full pr-4 text-[13px] font-bold transition-colors',
                                    active ? 'nav-tab-active bg-background text-foreground' : 'hover:bg-white/10',
                                )}
                            >
                                <item.icon className={cn('size-4.5', active ? 'text-gold-ink' : 'text-gold')} />
                                {item.title}
                            </NavLink>
                        );
                    })}
                </nav>

                {sidebar.team.length > 0 && (
                    <div className="px-6 pt-6">
                        <p className="text-gold mb-2.5 text-[11px] font-bold">فريق المكتب</p>
                        <div className="flex items-center">
                            {sidebar.team.map((name, i) => (
                                <span
                                    key={i}
                                    title={name}
                                    className="border-sidebar -ml-2 flex size-9 items-center justify-center rounded-full border-2 bg-[#e8ddc4] text-[11px] font-bold text-[#405b53]"
                                >
                                    {initials(name)}
                                </span>
                            ))}
                            <Link
                                href={route('admin.users.create')}
                                className="bg-gold border-sidebar flex size-9 items-center justify-center rounded-full border-2 text-[#20302b]"
                                title="إضافة مستخدم"
                            >
                                <Plus className="size-4" />
                            </Link>
                        </div>
                    </div>
                )}
            </SidebarContent>
        </Sidebar>
    );
}
