import { LucideIcon } from 'lucide-react';

export interface Auth {
    user: User;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    url: string;
    icon?: LucideIcon | null;
    isActive?: boolean;
}

export interface SharedData {
    name: string;
    auth: Auth;
    [key: string]: unknown;
}

export interface User {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    role: 'admin' | 'user';
    email_verified_at: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
}

export type DocumentType =
    | 'كتاب_رسمي'
    | 'طلب_مواطن'
    | 'نموذج_شكوى'
    | 'دعوة_اجتماع'
    | 'كتاب_توصية'
    | 'حضور_ومشاركة';

export const DOCUMENT_TYPES: { value: DocumentType; label: string; description: string }[] = [
    { value: 'كتاب_رسمي', label: 'كتاب رسمي', description: 'مراسلات رسمية بين الجهات' },
    { value: 'طلب_مواطن', label: 'طلب مواطن', description: 'طلبات ومراجعات المواطنين' },
    { value: 'نموذج_شكوى', label: 'نموذج شكوى', description: 'تقديم الشكاوى الرسمية' },
    { value: 'دعوة_اجتماع', label: 'دعوة اجتماع', description: 'دعوات حضور الاجتماعات' },
    { value: 'كتاب_توصية', label: 'كتاب توصية', description: 'خطابات التوصية الرسمية' },
    { value: 'حضور_ومشاركة', label: 'حضور ومشاركة', description: 'نماذج تسجيل الحضور' },
];

export interface DocumentAttachment {
    id: number;
    document_id: number;
    original_name: string;
    mime_type: string;
    size: number;
    created_at: string;
}

export interface Document {
    id: number;
    user_id: number;
    type: DocumentType;
    type_label: string;
    title: string;
    doc_number: string;
    data: Record<string, string>;
    status: 'draft' | 'submitted';
    deleted_at?: string | null;
    qr_token?: string | null;
    created_at: string;
    updated_at: string;
    user?: User;
    attachments?: DocumentAttachment[];
}

export interface DocumentTemplate {
    id: number;
    name: string;
    description: string | null;
    to_title: string | null;
    subject: string | null;
    body: string;
}

export interface OfficeSetting {
    office_name_ar: string;
    office_name_en: string;
    mp_name_ar: string;
    mp_name_en: string;
    mp_title_ar: string;
    mp_title_en: string;
    committee_ar: string;
    committee_en: string;
    phone: string;
    email: string;
    address: string;
    print_margin_top: string;
    /** '1' when the paper already carries the letterhead, so it is never printed. */
    preprinted_paper?: string;
    logo_path?: string;
    signature_path?: string;
    /** Gold unless '0': the name picture is painted gold as shown, the uploaded file stays as it is. */
    signature_gold?: string;
    /** '0' to leave the name's place empty on paper, for signing by hand or paper that carries it. */
    signature_print?: string;
    /** A picture of the whole blank office paper, used for the copy saved on the computer. */
    letterhead_path?: string;
    copy_presets?: string;
}

export interface PaginatedData<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: { url: string | null; label: string; active: boolean }[];
}
