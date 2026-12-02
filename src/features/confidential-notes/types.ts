// Confidential disclosure ng student. Admin lang ang may access.
export type ConfidentialNote = {
    id: number;
    note: string;
    author: string;
    created_label: string;
    edited_label: string | null;
    // Para sa Archived tab lang
    archived_by: string | null;
    archived_label: string | null;
};

// Isang hanay sa History table (galing sa access log)
export type HistoryRow = {
    id: number;
    date_label: string;
    action_label: string;
    actor: string;
    detail: string;
};

export const CONFIDENTIAL_NOTE_MAX = 2000;
