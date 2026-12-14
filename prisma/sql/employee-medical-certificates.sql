-- Medical certificate ng employee (hiwalay sa student_medical_certificates).
-- Idempotent: ligtas patakbuhin ulit.
CREATE TABLE IF NOT EXISTS employee_medical_certificates (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES employees(employee_id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size INTEGER NOT NULL,
    file_data BYTEA NOT NULL,
    uploaded_by INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    source VARCHAR(20) NOT NULL DEFAULT 'upload',
    archived_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS employee_medical_certificates_employee_idx
    ON employee_medical_certificates (employee_id, created_at DESC);

-- RLS on: walang policy, kaya hindi maaabot ng anon/authenticated keys.
-- Ang app ay kumokonekta sa pamamagitan ng Prisma (table owner), kaya hindi ito maaapektuhan.
ALTER TABLE employee_medical_certificates ENABLE ROW LEVEL SECURITY;