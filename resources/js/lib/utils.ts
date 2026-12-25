import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Offered on every new letter; the writer may change or clear them. */
export const DEFAULT_GREETING = 'تحية طيبة وبعد...';
export const DEFAULT_CLOSING = 'مع فائق الاحترام والتقدير';
export const DEFAULT_TO_PREFIX = 'إلى /';
export const DEFAULT_SUBJECT_PREFIX = 'م /';
export const LETTER_DEFAULTS = {
    greeting: DEFAULT_GREETING,
    closing: DEFAULT_CLOSING,
    to_prefix: DEFAULT_TO_PREFIX,
    subject_prefix: DEFAULT_SUBJECT_PREFIX,
};

/** The way dates are written on the letters: 2026/09/17. */
export function letterDate(date: Date = new Date()): string {
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('/');
}

/** Lays a date out right to left, the year first, without changing its digits. */
export function paperDate(date: string): string {
    // A right-to-left mark on each side keeps the parts from reading as one left-to-right number.
    return date.replace(/\//g, '\u200F/\u200F');
}

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
