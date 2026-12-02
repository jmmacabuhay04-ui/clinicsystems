-- Confidential notes ng student. Admin lang ang nakakagawa, nakakakita, nag-e-edit, at nagbubura.
-- Patakbuhin sa database na ginagamit ng app (Supabase SQL Editor o: npx prisma db execute --file ... --schema prisma/schema.prisma)

CREATE TABLE IF NOT EXISTS student_confidential_notes (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    note TEXT NOT NULL,
    created_by INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_confidential_notes_student
    ON student_confidential_notes (student_id, created_at DESC);