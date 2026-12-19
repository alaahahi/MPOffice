import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Offered on every new letter; the writer may change or clear them. */
export const DEFAULT_GREETING = 'تحية طيبة وبعد...';
export const DEFAULT_CLOSING = 'مع فائق الاحترام والتقدير';

/** The way dates are written on the letters: 2026/09/17. */
export function letterDate(date: Date = new Date()): string {
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('/');
}

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
