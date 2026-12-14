-- Markahan kung kailan unang nakita ng doctor ang clinic certificate (para mawala sa bell count).
-- Idempotent: ligtas patakbuhin ulit.
ALTER TABLE student_medical_certificates ADD COLUMN IF NOT EXISTS viewed_at TIMESTAMPTZ;
ALTER TABLE employee_medical_certificates ADD COLUMN IF NOT EXISTS viewed_at TIMESTAMPTZ;