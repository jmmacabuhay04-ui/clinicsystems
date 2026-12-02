-- Archive para sa confidential disclosures: hindi binubura nang tuluyan, inililipat sa Archived tab ng admin.
-- Patakbuhin pagkatapos ng student-confidential-notes.sql.

ALTER TABLE student_confidential_notes
    ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ NULL,
    ADD COLUMN IF NOT EXISTS archived_by INTEGER NULL;

CREATE INDEX IF NOT EXISTS idx_student_confidential_notes_archived
    ON student_confidential_notes (student_id, archived_at);