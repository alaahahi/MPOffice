import { parseFormats, rebase } from '@/lib/rich-text';
import { fillTemplate } from '@/lib/template';
import { LETTER_DEFAULTS } from '@/lib/utils';

type Data = Record<string, string>;

/** The lines of a letter as they read on paper: the parts that can be formatted. */
export function letterParts(data: Data): Record<string, string> {
    const d = data.template_id ? fillTemplate(data) : data;

    // The usual wording for letters saved before it was editable; a cleared one stays away.
    const usual = (key: 'greeting' | 'to_prefix' | 'subject_prefix') => (key in d ? d[key] : LETTER_DEFAULTS[key]) || '';
    const line = (...words: string[]) => words.filter(Boolean).join(' ');

    return {
        to: d.to_title || d.to_name ? line(usual('to_prefix'), d.to_title) : '',
        to_name: d.to_name ? `${d.to_name} المحترم` : '',
        subject: d.subject ? line(usual('subject_prefix'), d.subject) : '',
        greeting: usual('greeting'),
        body: d.body || '',
        closing: d.closing || '',
    };
}

/** After a field is edited, moves the formatting along with the words. Call with the new data. */
export function keepFormats(data: Data): Data {
    const formats = parseFormats(data.formats);
    if (!Object.keys(formats).length) return data;

    for (const [part, text] of Object.entries(letterParts(data))) {
        if (formats[part] && text) formats[part] = rebase(formats[part], text);
    }

    return { ...data, formats: JSON.stringify(formats) };
}
