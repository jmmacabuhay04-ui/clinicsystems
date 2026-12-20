"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FilePlus } from "lucide-react";
import ConfirmButton from "@/components/shared/confirm-button";
import CertificatePrintSheet, { type CertificateData } from "./certificate-print-sheet";

type Props = {
    studentId?: number;
    /** Base URL ng API; kapag wala, ang student endpoint ang gagamitin */
    endpoint?: string;
    studentLabel: string;
};

type CertificateInput = { purpose: string; remarks: string; specialty: string };

// Doctor: mag-isyu ng clinic medical certificate. Muna'y preview (view lang); naka-save lang kapag pinindot ang Save.
export default function MedicalCertificateIssue({ studentId, endpoint: baseEndpoint, studentLabel }: Props) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [purpose, setPurpose] = useState("");
    const [remarks, setRemarks] = useState("");
    const [specialty, setSpecialty] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pending, setPending] = useState<CertificateInput | null>(null);
    const [previewData, setPreviewData] = useState<CertificateData | null>(null);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const [, startTransition] = useTransition();

    const endpoint = `${baseEndpoint ?? `/api/medical-certificate/${studentId}`}?clinic=1`;

    // Hakbang 1: preview lang, hindi pa naka-save
    async function issue() {
        setSaving(true);
        setError(null);
        const input: CertificateInput = { purpose, remarks, specialty };
        try {
            const res = await fetch(endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...input, preview: true }),
            });
            if (!res.ok) {
                setError((await res.text()) || `Failed (HTTP ${res.status}). Please try again.`);
                return;
            }
            const data = (await res.json()) as { certificate?: CertificateData };
            setOpen(false);
            setPurpose("");
            setRemarks("");
            setSpecialty("");
            if (data.certificate) {
                setPending(input);
                setPreviewError(null);
                setPreviewData(data.certificate);
            }
        } catch {
            setError("Could not reach the server. Please try again.");
        } finally {
            setSaving(false);
        }
    }

    // Save: dito pa lang ise-save sa record
    async function save() {
        if (!pending) return;
        setSaving(true);
        setPreviewError(null);
        try {
            const res = await fetch(endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(pending),
            });
            if (!res.ok) {
                setPreviewError((await res.text()) || `Failed (HTTP ${res.status}). Please try again.`);
                return;
            }
            setPending(null);
            setPreviewData(null);
            startTransition(() => router.refresh());
        } catch {
            setPreviewError("Could not reach the server. Please try again.");
        } finally {
            setSaving(false);
        }
    }

    // Cancel: walang na-save
    function cancelPreview() {
        setPending(null);
        setPreviewData(null);
        setPreviewError(null);
    }

    return (
        <>
            {previewData && (
                <div
                    style={{
                        position: "fixed",
                        inset: 0,
                        zIndex: 9998,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "16px",
                        backgroundColor: "rgba(0,0,0,0.45)",
                    }}
                >
                    <div className="max-h-[90vh] w-full max-w-[900px] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                        <CertificatePrintSheet data={previewData} preview />
                        {previewError && <p className="mt-4 text-sm text-red-600">{previewError}</p>}
                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={cancelPreview}
                                disabled={saving}
                                className="h-10 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={save}
                                disabled={saving}
                                className="h-10 rounded-lg bg-[#15664f] px-5 text-sm font-semibold text-white hover:bg-[#0f5140] disabled:opacity-60"
                            >
                                {saving ? "Saving..." : "Save"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15664f] hover:underline"
            >
                <FilePlus className="h-4 w-4" />
                Issue Clinic Certificate
            </button>

            {open && (
                <div
                    style={{
                        position: "fixed",
                        inset: 0,
                        zIndex: 9998,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "16px",
                        backgroundColor: "rgba(0,0,0,0.45)",
                    }}
                >
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <h2 className="text-lg font-semibold text-gray-900">Issue bcas care certificate</h2>
                        <p className="mt-1 text-sm text-gray-600">
                            For {studentLabel}. You can preview it first, then Save or Cancel.
                        </p>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                issue();
                            }}
                            className="mt-4 space-y-3"
                        >
                            <label className="block space-y-1">
                                <span className="text-sm font-medium text-gray-700">Purpose *</span>
                                <input
                                    required
                                    maxLength={200}
                                    value={purpose}
                                    onChange={(e) => setPurpose(e.target.value)}
                                    placeholder="e.g. School clearance"
                                    className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm"
                                />
                            </label>
                            <label className="block space-y-1">
                                <span className="text-sm font-medium text-gray-700">Specialty of the doctor *</span>
                                <input
                                    required
                                    maxLength={100}
                                    value={specialty}
                                    onChange={(e) => setSpecialty(e.target.value)}
                                    placeholder="e.g. Pediatrician"
                                    className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm"
                                />
                            </label>
                            <label className="block space-y-1">
                                <span className="text-sm font-medium text-gray-700">Remarks</span>
                                <textarea
                                    maxLength={500}
                                    rows={3}
                                    value={remarks}
                                    onChange={(e) => setRemarks(e.target.value)}
                                    placeholder="Optional, e.g. advised to rest for 2 days"
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                                />
                            </label>
                            {error && <p className="text-sm text-red-600">{error}</p>}
                            <div className="mt-2 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    className="h-10 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <ConfirmButton
                                    title="Preview this certificate?"
                                    message={`Preview the bcas care medical certificate for ${studentLabel}? It is not saved until you press Save.`}
                                    confirmLabel="Preview"
                                    disabled={saving || !purpose.trim() || !specialty.trim()}
                                    className="h-10 rounded-lg bg-[#15664f] px-5 text-sm font-semibold text-white hover:bg-[#0f5140] disabled:opacity-60"
                                >
                                    {saving ? "Loading..." : "Preview"}
                                </ConfirmButton>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}