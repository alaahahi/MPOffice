import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const PAUSE_MS = 500;

/** Searches once the typing pauses, so that a word costs one request and not one per letter. */
export default function SearchBox({ initial = '', onSearch }: { initial?: string; onSearch: (value: string) => void }) {
    const [value, setValue] = useState(initial);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const sent = useRef(initial);
    // The latest handler: a filter may change while the timer is still waiting.
    const handler = useRef(onSearch);
    handler.current = onSearch;

    useEffect(() => () => clearTimeout(timer.current), []);

    function change(next: string) {
        setValue(next);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => {
            if (next.trim() === sent.current) return;
            sent.current = next.trim();
            handler.current(sent.current);
        }, PAUSE_MS);
    }

    return (
        <div className="relative min-w-[240px] flex-1">
            <Search className="text-muted-foreground absolute end-3 top-1/2 size-4 -translate-y-1/2" />
            <input
                type="search"
                aria-label="بحث"
                className="bg-card h-10 w-full rounded-full border ps-4 pe-10 text-sm"
                placeholder="بحث بالعنوان أو العدد أو الاسم أو الملاحظة..."
                value={value}
                onChange={(e) => change(e.target.value)}
            />
        </div>
    );
}
