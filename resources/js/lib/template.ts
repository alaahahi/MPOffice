// A template marks each value to be filled in as {name}; the values are stored as data['var:name'].
const PLACEHOLDER = /\{([^{}\n]{1,40})\}/g;
const FIELDS = ['to_title', 'to_name', 'subject', 'body'] as const;

type Data = Record<string, string>;

export function templateVariables(data: Data): string[] {
    const names = FIELDS.flatMap((field) => [...(data[field] ?? '').matchAll(PLACEHOLDER)].map((match) => match[1]));
    return [...new Set(names)];
}

export function fillTemplate(data: Data): Data {
    const filled = { ...data };
    for (const field of FIELDS) {
        filled[field] = (data[field] ?? '').replace(PLACEHOLDER, (placeholder, name) => data[`var:${name}`] || placeholder);
    }
    return filled;
}
