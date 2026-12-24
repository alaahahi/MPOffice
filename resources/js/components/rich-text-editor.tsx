import { applyAlign, applyStyle, clearFormats, isSet, parseFormats, type Formats, type Target } from '@/lib/rich-text';
import { cn } from '@/lib/utils';
import { AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Italic, RemoveFormatting, Underline } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const SIZES = [12, 14, 16, 18, 20, 24, 28, 32];

/** What is selected inside the letter; a bare click stands for the whole line. */
function selectedTargets(root: HTMLElement): Target[] | null {
    const selection = window.getSelection();
    if (!selection?.rangeCount || !root.contains(selection.anchorNode)) return null;
    const range = selection.getRangeAt(0);

    const offset = (element: Element, node: Node, at: number) => {
        const before = document.createRange();
        before.selectNodeContents(element);
        before.setEnd(node, at);
        return before.toString().length;
    };

    const targets: Target[] = [];
    for (const element of root.querySelectorAll<HTMLElement>('[data-part]')) {
        if (!range.intersectsNode(element)) continue;
        const text = element.textContent ?? '';
        let start = 0;
        let end = text.length;
        if (!range.collapsed) {
            if (element.contains(range.startContainer)) start = offset(element, range.startContainer, range.startOffset);
            if (element.contains(range.endContainer)) end = offset(element, range.endContainer, range.endOffset);
        }
        if (end > start) targets.push({ part: element.dataset.part!, text, start, end });
    }
    return targets;
}

/** A Word-like toolbar over the letter preview: select words on the page, then press a button. */
export default function RichTextEditor({
    value,
    onChange,
    children,
}: {
    value?: string;
    onChange: (value: string) => void;
    children: React.ReactNode;
}) {
    const root = useRef<HTMLDivElement>(null);
    const [targets, setTargets] = useState<Target[]>([]);
    const formats = parseFormats(value);

    useEffect(() => {
        // The last selection made in the letter stays the target while the toolbar is in use.
        const follow = () => {
            const next = root.current && selectedTargets(root.current);
            if (next) setTargets(next);
        };
        document.addEventListener('selectionchange', follow);
        return () => document.removeEventListener('selectionchange', follow);
    }, []);

    // The wording may have changed since it was selected.
    const current = targets.flatMap((target) => {
        const text = root.current?.querySelector(`[data-part="${CSS.escape(target.part)}"]`)?.textContent;
        return text === target.text ? [target] : [];
    });

    const save = (next: Formats) => onChange(Object.keys(next).length ? JSON.stringify(next) : '');

    const button = (label: string, Icon: typeof Bold, run: () => void, pressed = false) => (
        <button
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={pressed}
            disabled={!current.length}
            // Keeps the words selected.
            onMouseDown={(e) => e.preventDefault()}
            onClick={run}
            className={cn(
                'hover:bg-muted flex size-8 items-center justify-center rounded-md disabled:opacity-40',
                pressed && 'bg-primary text-primary-foreground hover:bg-primary',
            )}
        >
            <Icon className="size-4" />
        </button>
    );

    const toggle = (key: 'bold' | 'italic' | 'underline') => () =>
        save(applyStyle(formats, current, { [key]: !isSet(formats, current, key) }));

    return (
        <>
            <div role="toolbar" aria-label="تنسيق النص" className="bg-card sticky top-0 z-10 mb-2 flex flex-wrap items-center gap-1 rounded-lg border p-1.5 shadow-sm">
                <select
                    aria-label="حجم الخط"
                    disabled={!current.length}
                    value=""
                    onChange={(e) => save(applyStyle(formats, current, { size: Number(e.target.value) }))}
                    className="bg-background h-8 rounded-md border px-2 text-sm disabled:opacity-40"
                >
                    <option value="" disabled>
                        حجم الخط
                    </option>
                    {SIZES.map((size) => (
                        <option key={size} value={size}>
                            {size}
                        </option>
                    ))}
                </select>
                {button('عريض', Bold, toggle('bold'), isSet(formats, current, 'bold'))}
                {button('مائل', Italic, toggle('italic'), isSet(formats, current, 'italic'))}
                {button('تحته خط', Underline, toggle('underline'), isSet(formats, current, 'underline'))}
                <span className="bg-border mx-1 h-5 w-px" />
                {button('محاذاة لليمين', AlignRight, () => save(applyAlign(formats, current, 'right')))}
                {button('توسيط', AlignCenter, () => save(applyAlign(formats, current, 'center')))}
                {button('محاذاة لليسار', AlignLeft, () => save(applyAlign(formats, current, 'left')))}
                {button('ضبط', AlignJustify, () => save(applyAlign(formats, current, 'justify')))}
                <span className="bg-border mx-1 h-5 w-px" />
                {button('مسح التنسيق', RemoveFormatting, () => save(clearFormats(formats, current)))}
                <span className="text-muted-foreground ms-auto text-xs">حدد كلمات من الكتاب ثم اختر التنسيق</span>
            </div>
            <div ref={root}>{children}</div>
        </>
    );
}
