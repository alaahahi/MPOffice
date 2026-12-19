const PREFIX = 'mpoffice_draft_';
const CHANGED = 'mpoffice:drafts-changed';
const DISCARDED = 'mpoffice:draft-discarded';

export interface Draft<T = Record<string, unknown>> {
    key: string;
    savedAt: number;
    data: T;
}

// Scoped by account, so people sharing a browser never see each other's drafts.
const prefixOf = (userId: number) => `${PREFIX}${userId}_`;

export function loadDraft<T>(userId: number, key: string): Draft<T> | null {
    try {
        const stored = JSON.parse(localStorage.getItem(prefixOf(userId) + key) ?? 'null');
        return stored?.data ? { key, savedAt: stored.savedAt, data: stored.data } : null;
    } catch {
        return null;
    }
}

export function saveDraft(userId: number, key: string, data: object) {
    // Reopening a draft must not reset its age.
    if (JSON.stringify(loadDraft(userId, key)?.data) === JSON.stringify(data)) return;

    try {
        localStorage.setItem(prefixOf(userId) + key, JSON.stringify({ savedAt: Date.now(), data }));
        window.dispatchEvent(new Event(CHANGED));
    } catch {
        // Storage can be full or blocked; the form itself keeps working.
    }
}

export function clearDraft(userId: number, key: string) {
    localStorage.removeItem(prefixOf(userId) + key);
    window.dispatchEvent(new Event(CHANGED));
}

/** Deleted by the person: an open form holding this draft has to empty itself too. */
export function discardDraft(userId: number, key: string) {
    clearDraft(userId, key);
    window.dispatchEvent(new CustomEvent(DISCARDED, { detail: key }));
}

export function listDrafts(userId: number): Draft[] {
    const prefix = prefixOf(userId);

    return Object.keys(localStorage)
        .filter((name) => name.startsWith(prefix))
        .map((name) => loadDraft<Record<string, unknown>>(userId, name.slice(prefix.length)))
        .filter((draft): draft is Draft => draft !== null)
        .sort((a, b) => b.savedAt - a.savedAt);
}

export function onDraftsChanged(listener: () => void) {
    window.addEventListener(CHANGED, listener);
    window.addEventListener('storage', listener);

    return () => {
        window.removeEventListener(CHANGED, listener);
        window.removeEventListener('storage', listener);
    };
}

export function onDraftDiscarded(listener: (key: string) => void) {
    const handler = (event: Event) => listener((event as CustomEvent<string>).detail);
    window.addEventListener(DISCARDED, handler);

    return () => window.removeEventListener(DISCARDED, handler);
}

export function formatDraftAge(savedAt: number): string {
    const diff = Math.floor((Date.now() - savedAt) / 1000);
    if (diff < 60) return 'منذ لحظات';
    if (diff < 3600) return `منذ ${Math.floor(diff / 60)} دقيقة`;
    if (diff < 86400) return `منذ ${Math.floor(diff / 3600)} ساعة`;
    return `منذ ${Math.floor(diff / 86400)} يوم`;
}
