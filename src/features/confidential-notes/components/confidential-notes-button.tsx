"use client";

import { useEffect, useState } from "react";
import { Archive, Lock, Pencil, RotateCcw, Trash2, X } from "lucide-react";
import ConfirmButton from "@/components/shared/confirm-button";
import {
    createConfidentialNote,
    deleteConfidentialNote,
    permanentlyDeleteConfidentialNote,
    restoreConfidentialNote,
    updateConfidentialNote,
    verifyAdminPassword,
} from "../actions";
import { CONFIDENTIAL_NOTE_MAX, type ConfidentialNote, type HistoryRow } from "../types";

type Props = {
    studentId: number;
    studentName: string;
    active: ConfidentialNote[];
    archived: ConfidentialNote[];
    history: HistoryRow[];
};

type Tab = "active" | "archived" | "history";

// Kulay ng badge sa History: Added, Edited, Archived, Restored
function actionStyle(label: string): string {
    switch (label) {
        case "Added":
            return "bg-emerald-100 text-emerald-800";
        case "Edited":
            return "bg-sky-100 text-sky-800";
        case "Archived":
            return "bg-amber-100 text-amber-800";
        case "Restored":
            return "bg-violet-100 text-violet-800";
        case "Deleted":
            return "bg-red-100 text-red-800";
        default:
            return "bg-gray-100 text-gray-700";
    }
}

function errorText(e: unknown) {
    return e instanceof Error ? e.message : "Something went wrong. Please try again.";
}

export default function ConfidentialNotesButton({ studentId, studentName, active, archived, history }: Props) {
    const [open, setOpen] = useState(false);
    const [tab, setTab] = useState<Tab>("active");
    const [editingId, setEditingId] = useState<number | null>(null);
    const [error, setError] = useState("");
    const [gateOpen, setGateOpen] = useState(false);
    const [password, setPassword] = useState("");
    const [gateError, setGateError] = useState("");
    const [checking, setChecking] = useState(false);

    // Escape para isara
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpen(false);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open]);

    function close() {
        setOpen(false);
        setTab("active");
        setEditingId(null);
        setError("");
    }

    const fieldClass =
        "w-full rounded-xl border border-[#dcebe3] bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-[#15664f] focus:ring-4 focus:ring-[#15664f]/10";

    const tabs: { key: Tab; label: string; count?: number }[] = [
        { key: "active", label: "Disclosures", count: active.length },
        { key: "archived", label: "Archived", count: archived.length },
        { key: "history", label: "History" },
    ];

    return (
        <>
            <button
                type="button"
                onClick={() => {
                    setPassword("");
                    setGateError("");
                    setGateOpen(true);
                }}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 text-sm font-semibold text-amber-900 shadow-sm hover:bg-amber-100"
            >
                <Lock className="h-4 w-4" />
                Confidential Health Disclosures
                <span className="rounded-full bg-amber-200 px-2 py-0.5 text-xs font-bold text-amber-900">{active.length}</span>
            </button>

            {/* Password ng admin bago makita ang disclosures */}
            {gateOpen ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="presentation">
                    <form
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="confidential-gate-title"
                        onSubmit={async (e) => {
                            e.preventDefault();
                            setChecking(true);
                            setGateError("");
                            try {
                                const res = await verifyAdminPassword(password);
                                if (res.ok) {
                                    setGateOpen(false);
                                    setPassword("");
                                    setOpen(true);
                                } else {
                                    setGateError(res.error ?? "Incorrect password.");
                                }
                            } catch (err) {
                                setGateError(errorText(err));
                            } finally {
                                setChecking(false);
                            }
                        }}
                        className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-xl"
                    >
                        <div>
                            <h2 id="confidential-gate-title" className="flex items-center gap-2 text-lg font-semibold text-gray-900">
                                <Lock className="h-4 w-4 text-amber-700" />
                                Admin Password Required
                            </h2>
                            <p className="mt-1 text-sm text-gray-600">
                                Enter your admin password to view confidential disclosures. This access will be recorded.
                            </p>
                        </div>
                        <input
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            autoFocus
                            placeholder="Password"
                            aria-label="Admin password"
                            className={fieldClass}
                        />
                        {gateError ? (
                            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                                {gateError}
                            </p>
                        ) : null}
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setGateOpen(false);
                                    setPassword("");
                                    setGateError("");
                                }}
                                className="h-10 rounded-lg border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={checking}
                                className="h-10 rounded-lg bg-[#15664f] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#10523f] disabled:opacity-60"
                            >
                                {checking ? "Checking..." : "Unlock"}
                            </button>
                        </div>
                    </form>
                </div>
            ) : null}

            {open ? (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                    onClick={close}
                    role="presentation"
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="confidential-notes-title"
                        onClick={(e) => e.stopPropagation()}
                        className="flex h-[92vh] max-h-[95vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
                    >
                        <div className="flex items-start justify-between gap-3 border-b border-gray-100 p-5">
                            <div className="min-w-0">
                                <h2 id="confidential-notes-title" className="flex items-center gap-2 text-lg font-semibold text-gray-900">
                                    <Lock className="h-4 w-4 text-amber-700" />
                                    Confidential Health Disclosures
                                </h2>
                                <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-amber-800">
                                    (Sensitive Health Information)
                                </p>
                                <p className="mt-1 break-words text-sm text-gray-600">{studentName}</p>
                                <p className="mt-1 text-xs text-amber-800">
                                    Only admins can view, add, edit, and archive these disclosures.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={close}
                                aria-label="Close"
                                className="shrink-0 rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Tabs: Disclosures, Archived, History */}
                        <div className="flex flex-wrap gap-2 border-b border-gray-100 px-5 py-3" role="tablist">
                            {tabs.map((t) => (
                                <button
                                    key={t.key}
                                    type="button"
                                    role="tab"
                                    aria-selected={tab === t.key}
                                    onClick={() => {
                                        setTab(t.key);
                                        setEditingId(null);
                                        setError("");
                                    }}
                                    className={`inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold ${tab === t.key
                                        ? "bg-[#15664f] text-white"
                                        : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                                        }`}
                                >
                                    {t.label}
                                    {t.count !== undefined ? (
                                        <span
                                            className={`rounded-full px-2 py-0.5 text-xs font-bold ${tab === t.key ? "bg-white/25 text-white" : "bg-gray-100 text-gray-700"
                                                }`}
                                        >
                                            {t.count}
                                        </span>
                                    ) : null}
                                </button>
                            ))}
                        </div>

                        <div className="flex-1 space-y-5 overflow-y-auto p-5">
                            {error ? (
                                <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                                    {error}
                                </p>
                            ) : null}

                            {/* HISTORY */}
                            {tab === "history" ? (
                                history.length === 0 ? (
                                    <p className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">
                                        No history yet.
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        <p className="text-xs text-gray-600">
                                            Log of all changes to this student&apos;s disclosures, newest first.
                                        </p>

                                        {/* Desktop: table */}
                                        <div className="hidden overflow-hidden rounded-xl border border-gray-300 md:block">
                                            <table className="w-full table-fixed text-left text-sm">
                                                <thead className="bg-[#15664f] text-white">
                                                    <tr>
                                                        <th className="w-44 px-4 py-2.5 font-semibold">Date</th>
                                                        <th className="w-32 px-4 py-2.5 font-semibold">Action</th>
                                                        <th className="w-64 px-4 py-2.5 font-semibold">By</th>
                                                        <th className="px-4 py-2.5 font-semibold">Detail</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {history.map((h, i) => (
                                                        <tr key={h.id} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                                                            <td className="border-t border-gray-200 px-4 py-2.5 text-gray-700">{h.date_label}</td>
                                                            <td className="border-t border-gray-200 px-4 py-2.5">
                                                                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${actionStyle(h.action_label)}`}>
                                                                    {h.action_label}
                                                                </span>
                                                            </td>
                                                            <td className="border-t border-gray-200 px-4 py-2.5 text-gray-900 break-all">{h.actor}</td>
                                                            <td className="border-t border-gray-200 px-4 py-2.5 text-gray-600 break-words whitespace-normal">{h.detail}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>

                                        {/* Mobile: card list */}
                                        <ul className="space-y-2 md:hidden">
                                            {history.map((h) => (
                                                <li key={h.id} className="rounded-xl border border-gray-300 bg-white p-3">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${actionStyle(h.action_label)}`}>
                                                            {h.action_label}
                                                        </span>
                                                        <span className="text-xs text-gray-500">{h.date_label}</span>
                                                    </div>
                                                    <p className="mt-2 text-sm font-medium text-gray-900">{h.actor}</p>
                                                    <p className="mt-1 break-words text-sm text-gray-600">{h.detail}</p>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )
                            ) : null}

                            {/* ARCHIVED */}
                            {tab === "archived" ? (
                                archived.length === 0 ? (
                                    <p className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">
                                        No archived disclosures.
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        <p className="text-xs text-gray-600">
                                            Hidden from the Disclosures tab. Restore to bring them back to the active list.
                                        </p>
                                        <ul className="space-y-3">
                                            {archived.map((n, i) => (
                                                <li key={n.id} className="overflow-hidden rounded-lg border-2 border-gray-400 bg-white">
                                                    <div className="bg-[#15664f] px-3 py-2 text-sm font-semibold text-white">
                                                        Archived disclosure {archived.length - i}
                                                    </div>
                                                    <div className="grid grid-cols-[7rem_minmax(0,1fr)] text-sm">
                                                        <div className="border-b border-r border-gray-400 bg-[#e3f1e9] px-3 py-2 font-semibold text-[#15664f]">Logged by</div>
                                                        <div className="border-b border-gray-400 px-3 py-2 text-gray-900">{n.author}</div>
                                                        <div className="border-b border-r border-gray-400 bg-[#e3f1e9] px-3 py-2 font-semibold text-gray-700">Date added</div>
                                                        <div className="border-b border-gray-400 px-3 py-2 text-gray-900">{n.created_label}</div>
                                                        <div className="border-b border-r border-gray-400 bg-[#e3f1e9] px-3 py-2 font-semibold text-gray-700">Archived by</div>
                                                        <div className="border-b border-gray-400 px-3 py-2 text-gray-900">{n.archived_by ?? "Unknown"}</div>
                                                        <div className="border-r border-gray-400 bg-[#e3f1e9] px-3 py-2 font-semibold text-gray-700">Archived on</div>
                                                        <div className="px-3 py-2 text-gray-900">{n.archived_label ?? "—"}</div>
                                                    </div>
                                                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#e3f1e9] px-3 py-2 text-xs text-gray-600">
                                                        <span className="font-semibold uppercase tracking-wide text-gray-700">Issue</span>
                                                        <div className="flex items-center gap-1">
                                                            <form action={restoreConfidentialNote.bind(null, studentId, n.id)}>
                                                                <ConfirmButton
                                                                    title="Restore this disclosure?"
                                                                    message="It will be moved back to the active disclosures."
                                                                    confirmLabel="Restore"
                                                                    className="inline-flex h-8 items-center gap-1 rounded-md border border-[#15664f] bg-white px-2.5 text-xs font-semibold text-[#15664f] hover:bg-[#e3f1e9]"
                                                                >
                                                                    <RotateCcw className="h-3.5 w-3.5" />
                                                                    Restore
                                                                </ConfirmButton>
                                                            </form>
                                                            <form action={permanentlyDeleteConfidentialNote.bind(null, studentId, n.id)}>
                                                                <ConfirmButton
                                                                    title="Permanently delete this disclosure?"
                                                                    message="This cannot be undone. The disclosure will be removed completely. The deletion will stay in the History."
                                                                    confirmLabel="Delete"
                                                                    danger
                                                                    className="inline-flex h-8 items-center gap-1 rounded-md border border-red-300 bg-white px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                                                                >
                                                                    <Trash2 className="h-3.5 w-3.5" />
                                                                    Delete
                                                                </ConfirmButton>
                                                            </form>
                                                        </div>
                                                    </div>
                                                    <div className="m-3 min-h-16 whitespace-pre-wrap break-words rounded border border-gray-300 bg-white p-3 text-sm text-gray-900">
                                                        {n.note}
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )
                            ) : null}

                            {/* DISCLOSURES (active) */}
                            {tab === "active" ? (
                                <>
                                    {/* Paalala sa confidentiality */}
                                    <details className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-sm text-gray-800">
                                        <summary className="cursor-pointer font-semibold text-amber-900">
                                            Confidentiality Guidelines
                                        </summary>
                                        <div className="mt-3 space-y-3">
                                            <p>
                                                A confidentiality issue happens when a student&apos;s private or personal information is shared,
                                                accessed, or disclosed without their permission.
                                            </p>
                                            <p className="font-semibold">Prevention:</p>
                                            <ul className="list-disc space-y-1 pl-5">
                                                <li>Keep records accessible only to authorized personnel.</li>
                                                <li>Use secure passwords and proper account permissions.</li>
                                                <li>Do not share personal or medical information without authorization.</li>
                                                <li>Obtain consent when collecting and using student information.</li>
                                                <li>Keep counseling and mental health records strictly confidential, accessible only to authorized counselors and professionals.</li>
                                                <li>Provide a safe, private environment for students seeking help.</li>
                                            </ul>
                                            <details className="rounded-lg border border-amber-200 bg-white p-3">
                                                <summary className="cursor-pointer font-semibold text-amber-900">
                                                    Examples of Confidentiality Issues (40)
                                                </summary>
                                                <div className="mt-3 space-y-4">
                                                    <div>
                                                        <p className="font-semibold">A. Personal Information</p>
                                                        <ul className="list-disc space-y-1 pl-5">
                                                            <li>Disclosure of personal information: full name, address, phone number, or family background shared without permission</li>
                                                            <li>Identity theft: someone uses a student&apos;s personal information without authorization</li>
                                                            <li>Unauthorized photo sharing: posting or distributing pictures without consent</li>
                                                            <li>Family problems disclosure: parental separation, financial difficulties, or family conflicts revealed</li>
                                                            <li>Private conversations between a student and a teacher shared without permission</li>
                                                        </ul>
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold">B. Mental Health and Emotional Issues</p>
                                                        <ul className="list-disc space-y-1 pl-5">
                                                            <li>Mental health information disclosure: anxiety, depression, or other concerns revealed</li>
                                                            <li>Counseling session disclosure: information from private guidance sessions shared</li>
                                                            <li>Emotional struggles exposure: personal experiences, fears, or difficulties revealed</li>
                                                            <li>Suicidal thoughts disclosure: sensitive information about self-harm or suicide improperly exposed</li>
                                                            <li>Bullying experience disclosure: information about a student who reported bullying shared</li>
                                                            <li>Trauma and abuse disclosure: history of abuse or trauma exposed</li>
                                                            <li>Psychological assessment disclosure: evaluation results shared without authorization</li>
                                                        </ul>
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold">C. Medical and Health Information</p>
                                                        <ul className="list-disc space-y-1 pl-5">
                                                            <li>Medical record leakage: unauthorized people access medical records</li>
                                                            <li>Illness disclosure: a student&apos;s medical condition revealed to classmates</li>
                                                            <li>Medication information exposure: prescribed medication shared</li>
                                                            <li>Clinic visit disclosure: the reason for a clinic visit revealed</li>
                                                            <li>Disability information disclosure: disability or special needs exposed</li>
                                                            <li>Medical test results exposure: lab or examination results shared without authorization</li>
                                                        </ul>
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold">D. Academic Information</p>
                                                        <ul className="list-disc space-y-1 pl-5">
                                                            <li>Unauthorized grade disclosure</li>
                                                            <li>Academic performance exposure: students with low performance publicly identified</li>
                                                            <li>Exam results leakage: results shared before official announcement</li>
                                                            <li>Student records access: unauthorized people view academic records</li>
                                                            <li>Disciplinary records disclosure: disciplinary history revealed</li>
                                                            <li>Scholarship information exposure: scholarship or financial assistance records shared</li>
                                                        </ul>
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold">E. Digital and Technology Issues</p>
                                                        <ul className="list-disc space-y-1 pl-5">
                                                            <li>Password sharing with unauthorized individuals</li>
                                                            <li>Hacking of student accounts</li>
                                                            <li>Database breach: student information in the school database exposed</li>
                                                            <li>Unauthorized file downloading of confidential documents</li>
                                                            <li>Social media privacy violation: private information shared online</li>
                                                            <li>Unauthorized screenshots of confidential records</li>
                                                            <li>Lost devices: phones, laptops, or computers exposing student data</li>
                                                            <li>Improper data disposal: documents with personal information thrown away without proper destruction</li>
                                                        </ul>
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold">F. School and Social Issues</p>
                                                        <ul className="list-disc space-y-1 pl-5">
                                                            <li>Bullying and gossip using private information</li>
                                                            <li>Discrimination based on medical, mental health, or personal background</li>
                                                            <li>Teacher misuse of confidential information for personal reasons</li>
                                                            <li>Unauthorized parent access to student information</li>
                                                            <li>Confidential complaint exposure: identity of complainants revealed</li>
                                                            <li>Incident report leakage: confidential reports about conflicts or incidents shared</li>
                                                            <li>Pregnancy information disclosure without authorization</li>
                                                            <li>Financial difficulties disclosure: financial status or inability to pay fees exposed</li>
                                                        </ul>
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold">Recommended confidentiality categories</p>
                                                        <ul className="list-disc space-y-1 pl-5">
                                                            <li>Personal: name, address, contact details</li>
                                                            <li>Mental Health: anxiety, depression, counseling records</li>
                                                            <li>Medical: illness, medication, clinic visits</li>
                                                            <li>Academic: grades, examination results</li>
                                                            <li>Disciplinary: complaints, violations, incident reports</li>
                                                            <li>Financial: tuition, scholarships, financial assistance</li>
                                                            <li>Digital: passwords, accounts, database records</li>
                                                            <li>Family: family background and personal problems</li>
                                                        </ul>
                                                    </div>
                                                    <p className="text-xs text-gray-700">
                                                        <span className="font-semibold">Important:</span> Not every disclosure is automatically prohibited.
                                                        Information should be shared only with a lawful basis, proper authorization, and a legitimate
                                                        need. In emergencies or safeguarding situations, appropriate professionals may need to share
                                                        limited information to protect a student&apos;s safety.
                                                    </p>
                                                </div>
                                            </details>
                                            <p>
                                                Follow the <span className="font-semibold">Data Privacy Act of 2012 (Republic Act No. 10173)</span>.
                                            </p>
                                            <p>
                                                <span className="font-semibold">Why this matters:</span> Students should feel safe discussing their
                                                mental health concerns without fear of judgment, gossip, discrimination, or exposure of their
                                                personal information.
                                            </p>
                                            <p className="text-xs text-amber-900">
                                                Student confidentiality protects their privacy, dignity, safety, and trust in the school.
                                            </p>
                                        </div>
                                    </details>

                                    {/* Bagong disclosure */}
                                    <form
                                        action={async (fd: FormData) => {
                                            setError("");
                                            try {
                                                await createConfidentialNote(studentId, fd);
                                            } catch (e) {
                                                setError(errorText(e));
                                            }
                                        }}
                                        className="space-y-2"
                                    >
                                        <label htmlFor="confidential-note-new" className="text-sm font-medium text-gray-700">
                                            Add a disclosure
                                        </label>
                                        <textarea
                                            id="confidential-note-new"
                                            name="note"
                                            required
                                            rows={6}
                                            maxLength={CONFIDENTIAL_NOTE_MAX}
                                            className={fieldClass}
                                            placeholder="Describe the issue..."
                                        />
                                        <div className="flex justify-end">
                                            <ConfirmButton
                                                title="Save this disclosure?"
                                                message="This disclosure will be added to the student's confidential record."
                                                confirmLabel="Save"
                                                className="h-10 rounded-lg bg-[#15664f] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#10523f]"
                                            >
                                                Save Disclosure
                                            </ConfirmButton>
                                        </div>
                                    </form>

                                    {/* Listahan */}
                                    {active.length === 0 ? (
                                        <p className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">
                                            No disclosures for this student yet.
                                        </p>
                                    ) : (
                                        <ul className="space-y-3">
                                            {active.map((n, i) => (
                                                <li key={n.id} className="overflow-hidden rounded-lg border-2 border-gray-400 bg-white">
                                                    <div className="bg-[#15664f] px-3 py-2 text-sm font-semibold text-white">
                                                        Disclosure {active.length - i}
                                                    </div>
                                                    {/* Parang form: label at value sa bawat hanay */}
                                                    <div className="grid grid-cols-[7rem_minmax(0,1fr)] text-sm">
                                                        <div className="border-b border-r border-gray-400 bg-gray-100 px-3 py-2 font-semibold text-gray-700">Logged by</div>
                                                        <div className="border-b border-gray-400 px-3 py-2 text-gray-900">{n.author}</div>
                                                        <div className="border-r border-gray-400 bg-gray-100 px-3 py-2 font-semibold text-gray-700">Date</div>
                                                        <div className="px-3 py-2 text-gray-900">
                                                            {n.created_label}
                                                            {n.edited_label ? ` (edited ${n.edited_label})` : ""}
                                                        </div>
                                                    </div>
                                                    <div className="flex flex-wrap items-center justify-between gap-2 bg-gray-100 px-3 py-2 text-xs text-gray-600">
                                                        <span className="font-semibold uppercase tracking-wide text-gray-700">Issue</span>
                                                        {editingId !== n.id ? (
                                                            <div className="flex items-center gap-1">
                                                                <form
                                                                    action={() => {
                                                                        setError("");
                                                                        setEditingId(n.id);
                                                                    }}
                                                                >
                                                                    <ConfirmButton
                                                                        title="Edit this disclosure?"
                                                                        message="You will be able to change the text of this disclosure."
                                                                        confirmLabel="Edit"
                                                                        className="inline-flex h-8 items-center gap-1 rounded-md border border-[#15664f] bg-white px-2.5 text-xs font-semibold text-[#15664f] hover:bg-[#e3f1e9]"
                                                                    >
                                                                        <Pencil className="h-3.5 w-3.5" />
                                                                        Edit
                                                                    </ConfirmButton>
                                                                </form>
                                                                <form action={deleteConfidentialNote.bind(null, studentId, n.id)}>
                                                                    <ConfirmButton
                                                                        title="Archive this disclosure?"
                                                                        message="It will be moved to the Archived tab. You can restore it later."
                                                                        confirmLabel="Archive"
                                                                        className="inline-flex h-8 items-center gap-1 rounded-md border border-gray-400 bg-white px-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                                                                    >
                                                                        <Archive className="h-3.5 w-3.5" />
                                                                        Archive
                                                                    </ConfirmButton>
                                                                </form>
                                                            </div>
                                                        ) : null}
                                                    </div>

                                                    {editingId === n.id ? (
                                                        <form
                                                            action={async (fd: FormData) => {
                                                                setError("");
                                                                try {
                                                                    await updateConfidentialNote(studentId, n.id, fd);
                                                                    setEditingId(null);
                                                                } catch (e) {
                                                                    setError(errorText(e));
                                                                }
                                                            }}
                                                            className="mt-2 space-y-2 p-3"
                                                        >
                                                            <textarea
                                                                name="note"
                                                                required
                                                                rows={3}
                                                                maxLength={CONFIDENTIAL_NOTE_MAX}
                                                                defaultValue={n.note}
                                                                className={fieldClass}
                                                                aria-label="Edit disclosure"
                                                            />
                                                            <div className="flex justify-end gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setEditingId(null)}
                                                                    className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                                                >
                                                                    Cancel
                                                                </button>
                                                                <ConfirmButton
                                                                    title="Save changes?"
                                                                    message="The disclosure will be updated with your changes."
                                                                    confirmLabel="Save"
                                                                    className="h-9 rounded-lg bg-[#15664f] px-3 text-sm font-semibold text-white hover:bg-[#10523f]"
                                                                >
                                                                    Save
                                                                </ConfirmButton>
                                                            </div>
                                                        </form>
                                                    ) : (
                                                        <div className="m-3 min-h-16 whitespace-pre-wrap break-words rounded border border-gray-300 bg-white p-3 text-sm text-gray-900">
                                                            {n.note}
                                                        </div>
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </>
                            ) : null}
                        </div>
                    </div>
                </div>
            ) : null}
        </>
    );
}