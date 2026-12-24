/**
 * Word-like formatting of the letter. The wording stays plain text in its own fields; the formatting
 * is kept beside it as ranges over each part of the letter, so no HTML is ever stored.
 */
export type Align = 'right' | 'center' | 'left' | 'justify';
export type Style = { bold?: boolean; italic?: boolean; underline?: boolean; size?: number };
type Run = [start: number, end: number, style: Style];
/** `text` is what the ranges were measured on, to move them along when the wording changes. */
export type PartFormat = { text: string; align?: Align; runs: Run[] };
export type Formats = Record<string, PartFormat>;

export function parseFormats(value?: string | null): Formats {
    try {
        return value ? (JSON.parse(value) as Formats) : {};
    } catch {
        return {};
    }
}

function toChars(format: PartFormat): Style[] {
    const chars: Style[] = Array.from({ length: format.text.length }, () => ({}));
    for (const [start, end, style] of format.runs) chars.fill(style, start, end);
    return chars;
}

const same = (a: Style, b: Style) => a.bold === b.bold && a.italic === b.italic && a.underline === b.underline && a.size === b.size;
const plain = (style: Style) => same(style, {});

function toRuns(chars: Style[]): Run[] {
    const runs: Run[] = [];
    chars.forEach((style, i) => {
        if (plain(style)) return;
        const last = runs[runs.length - 1];
        if (last && last[1] === i && same(last[2], style)) last[1] = i + 1;
        else runs.push([i, i + 1, style]);
    });
    return runs;
}

/** Keeps the formatting on the same words after an edit; newly typed text continues what it follows. */
export function rebase(format: PartFormat | undefined, text: string): PartFormat {
    if (!format) return { text, runs: [] };
    if (format.text === text) return format;

    const old = format.text;
    const limit = Math.min(old.length, text.length);
    let head = 0;
    while (head < limit && old[head] === text[head]) head++;
    let tail = 0;
    while (tail < limit - head && old[old.length - 1 - tail] === text[text.length - 1 - tail]) tail++;

    const chars = toChars(format);
    const middle = carry(old.slice(head, old.length - tail), text.slice(head, text.length - tail), chars, head);

    return { ...format, text, runs: toRuns([...chars.slice(0, head), ...middle, ...chars.slice(old.length - tail)]) };
}

/**
 * Styles for the stretch that changed. Words that survive keep theirs even when the text changed in
 * several places at once (a template value used twice, a paste); new text continues what it follows,
 * or what it was typed over.
 */
function carry(before: string, after: string, chars: Style[], offset: number): Style[] {
    let previous = chars[offset - 1] ?? chars[offset] ?? {};
    // Too large to compare letter by letter: a wholesale rewrite.
    if (before.length * after.length > 4_000_000) return Array.from({ length: after.length }, () => previous);

    // Longest common subsequence of the two stretches.
    const width = after.length + 1;
    const table = new Uint16Array((before.length + 1) * width);
    for (let i = before.length - 1; i >= 0; i--) {
        for (let j = after.length - 1; j >= 0; j--) {
            table[i * width + j] =
                before[i] === after[j] ? table[(i + 1) * width + j + 1] + 1 : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
        }
    }

    const styles: Style[] = [];
    let i = 0;
    while (styles.length < after.length) {
        const j = styles.length;
        if (i < before.length && before[i] === after[j]) {
            previous = chars[offset + i++];
            styles.push(previous);
        } else if (i < before.length && table[(i + 1) * width + j] >= table[i * width + j + 1]) {
            previous = chars[offset + i++];
        } else {
            styles.push(previous);
        }
    }
    return styles;
}

export function segments(format: PartFormat): { text: string; style: Style }[] {
    const parts: { text: string; style: Style }[] = [];
    let at = 0;
    for (const [start, end, style] of format.runs) {
        if (start > at) parts.push({ text: format.text.slice(at, start), style: {} });
        parts.push({ text: format.text.slice(start, end), style });
        at = end;
    }
    if (at < format.text.length) parts.push({ text: format.text.slice(at), style: {} });
    return parts;
}

/** A selected stretch of one part of the letter, with the text it was taken from. */
export type Target = { part: string; text: string; start: number; end: number };

export function isSet(formats: Formats, targets: Target[], key: 'bold' | 'italic' | 'underline'): boolean {
    return (
        targets.length > 0 &&
        targets.every((t) => toChars(rebase(formats[t.part], t.text)).slice(t.start, t.end).every((style) => style[key]))
    );
}

export function applyStyle(formats: Formats, targets: Target[], style: Style): Formats {
    const next = { ...formats };
    for (const target of targets) {
        const format = rebase(next[target.part], target.text);
        const chars = toChars(format);
        for (let i = target.start; i < target.end; i++) chars[i] = { ...chars[i], ...style };
        next[target.part] = { ...format, runs: toRuns(chars) };
    }
    return next;
}

export function applyAlign(formats: Formats, targets: Target[], align: Align): Formats {
    const next = { ...formats };
    for (const target of targets) next[target.part] = { ...rebase(next[target.part], target.text), align };
    return next;
}

export function clearFormats(formats: Formats, targets: Target[]): Formats {
    const next = { ...formats };
    for (const target of targets) delete next[target.part];
    return next;
}
