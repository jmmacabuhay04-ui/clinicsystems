"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import ConfirmButton from "@/components/shared/confirm-button";
import { AlertTriangle, CheckCircle, Upload } from "lucide-react";
import { fileNameMatchesStudent } from "../match";

type Props = {
    studentId?: number;
    /** Base URL ng API; kapag wala, ang student endpoint ang gagamitin */
    endpoint?: string;
    /** Pangalan at student number para sa confirmation (hal. "Juan Dela Cruz (2022-001)") */
    studentLabel: string;
    studentFirst: string;
    studentLast: string;
};

const MAX_BYTES = 5 * 1024 * 1024;

export default function MedicalCertificateUpload({ studentId, endpoint, studentLabel, studentFirst, studentLast }: Props) {
    const router = useRouter();
    const url = endpoint ?? `/api/medical-certificate/${studentId}`;
    const inputRef = useRef<HTMLInputElement>(null);
    const [error, setError] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);
    // File na hindi tugma ang pangalan ng student; naghihintay ng kumpirmasyon
    const [pending, setPending] = useState<File | null>(null);
    const [, startTransition] = useTransition();

    async function send(file: File) {
        setError(null);
        setUploading(true);
        try {
            const body = new FormData();
            body.append("file", file);
            const res = await fetch(url, { method: "POST", body });
            if (!res.ok) {
                setError((await res.text()) || "Upload failed.");
                return;
            }
            startTransition(() => router.refresh());
        } catch {
            setError("Could not reach the server. Please try again.");
        } finally {
            setUploading(false);
        }
    }

    // Bubukas ang file picker; kapag tugma ang pangalan, awtomatikong ina-upload.
    // Kapag hindi tugma, hihingi muna ng kumpirmasyon.
    function onFileChosen(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        if (file.size > MAX_BYTES) {
            setError("File is too large (max 5 MB).");
            return;
        }
        setError(null);
        // Laging may kumpirmasyon bago mag-upload, tugma man o hindi ang pangalan
        setPending(file);
    }

    const nameOk = pending ? fileNameMatchesStudent(pending.name, studentFirst, studentLast) : false;

    return (
        <div className="flex flex-col items-start">
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    inputRef.current?.click();
                }}
            >
                <ConfirmButton
                    title="Upload certificate?"
                    message={`Upload a medical certificate for ${studentLabel}? Make sure the certificate belongs to this student. Next, you will choose a PDF, JPG, or PNG file (max 5 MB).`}
                    confirmLabel="Choose file"
                    disabled={uploading}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15664f] hover:underline disabled:opacity-60"
                >
                    <Upload className="h-4 w-4" />
                    {uploading ? "Uploading..." : "Upload"}
                </ConfirmButton>
            </form>
            <input
                ref={inputRef}
                type="file"
                name="file"
                accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
                onChange={onFileChosen}
                className="hidden"
            />

            {pending && (
                <div
                    role="alert"
                    className={`mt-3 w-full max-w-md rounded-xl border p-4 text-sm shadow-sm ${nameOk ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-amber-300 bg-amber-50 text-amber-900"
                        }`}
                >
                    <div className="flex items-start gap-3">
                        <span
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${nameOk ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                                }`}
                        >
                            {nameOk ? <CheckCircle className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="font-semibold text-amber-950">
                                {fileNameMatchesStudent(pending.name, studentFirst, studentLast)
                                    ? "Confirm upload for this student."
                                    : "The file name does not match this student."}
                            </p>
                            <dl className="mt-2 space-y-1 rounded-lg bg-white/70 p-3 text-sm">
                                <div className="flex gap-2">
                                    <dt className="w-16 shrink-0 text-amber-800">File</dt>
                                    <dd className="min-w-0 break-all font-medium text-gray-900">{pending.name}</dd>
                                </div>
                                <div className="flex gap-2">
                                    <dt className="w-16 shrink-0 text-amber-800">Student</dt>
                                    <dd className="min-w-0 break-words font-medium text-gray-900">{studentLabel}</dd>
                                </div>
                            </dl>
                            <p className="mt-2 text-xs text-amber-800">
                                Check that this certificate belongs to this student before uploading.
                            </p>
                        </div>
                    </div>
                    <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            onClick={() => setPending(null)}
                            className="h-9 rounded-lg border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                const file = pending;
                                setPending(null);
                                void send(file);
                            }}
                            className="h-9 rounded-lg bg-[#15664f] px-4 text-sm font-semibold text-white hover:bg-[#10523f]"
                        >
                            {fileNameMatchesStudent(pending.name, studentFirst, studentLast) ? "Upload" : "Upload anyway"}
                        </button>
                    </div>
                </div>
            )}

            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
    );
}