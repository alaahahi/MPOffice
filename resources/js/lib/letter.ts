import { parseFormats, rebase } from '@/lib/rich-text';
import { fillTemplate } from '@/lib/template';
import { DEFAULT_GREETING } from '@/lib/utils';

type Data = Record<string, string>;

/** The lines of a letter as they read on paper: the parts that can be formatted. */
export function letterParts(data: Data): Record<string, string> {
    const d = data.template_id ? fillTemplate(data) : data;

    return {
        to: d.to_title || d.to_name ? `إلى / ${d.to_title || ''}` : '',
        to_name: d.to_name ? `${d.to_name} المحترم` : '',
        subject: d.subject ? `م / ${d.subject}` : '',
        // Letters saved before the greeting was editable all had the usual one.
        greeting: ('greeting' in d ? d.greeting : DEFAULT_GREETING) || '',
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
