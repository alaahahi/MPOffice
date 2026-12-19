import { Breadcrumbs } from '@/components/breadcrumbs';
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar';
import { type BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({ breadcrumbs = [] }: { breadcrumbs?: BreadcrumbItemType[] }) {
    const { state, isMobile } = useSidebar();

    // Pages without breadcrumbs only need a way to reopen the sidebar.
    if (breadcrumbs.length === 0 && state === 'expanded' && !isMobile) return null;

    return (
        <header className="flex h-16 shrink-0 items-center gap-2 px-6 md:px-4">
            <div className="flex items-center gap-2">
                <SidebarTrigger className="-mr-1" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
        </header>
    );
}
