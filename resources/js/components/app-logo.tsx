export default function AppLogo() {
    return (
        <>
            <div className="flex aspect-square size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground font-bold text-sm">
                م
            </div>
            <div className="me-1 grid flex-1 text-right text-sm">
                <span className="truncate leading-none font-semibold text-sidebar-foreground">MPOffice</span>
                <span className="truncate text-xs text-sidebar-foreground/60">النماذج الرسمية</span>
            </div>
        </>
    );
}
