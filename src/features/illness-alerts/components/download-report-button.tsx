"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Download } from "lucide-react";

type Series = { key: string; label: string; color: string };

// Isang row ng Case Log para sa Excel export (string lang, para ligtas ipasa mula server papunta client)
export type ExportRow = {
    date: string; // YYYY-MM-DD
    source: "visit" | "report" | "dental";
    patient_type: "student" | "employee";
    id_number: string;
    name: string;
    complaint: string;
    staff: string;
    status: string;
    reference: string;
};

const ALL_KEYS = ["visits", "reports", "dental"];
// Mga uri ng record (para sa "Total" na hanay sa Case Log Summary)
const RECORD_KEYS = ["visits", "reports", "dental"];

// Mapping ng checkbox key papunta sa source ng row
const KEY_TO_SOURCE: Record<string, ExportRow["source"]> = { visits: "visit", reports: "report", dental: "dental" };
const SOURCE_LABEL: Record<ExportRow["source"], string> = { visit: "Clinic Visit", report: "Health Report", dental: "Dental Report" };

// CSV cell: may quotes kung kailangan, at may proteksyon laban sa formula injection
function csvCell(value: string) {
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return `"${safe.replace(/"/g, '""')}"`;
}

// "Download Report": pipiliin muna kung aling uri ang isasama (Clinic Visits,
// Health Reports, Dental Reports). Ang napiling period sa date picker ang susundin.
// Binubuksan ang print window: piliin ang "Save as PDF" para ma-download.
export default function DownloadReportButton({
    fileName,
    series,
    rows = [],
}: {
    fileName: string;
    series: Series[];
    rows?: ExportRow[];
}) {
    const boxRef = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const [chosen, setChosen] = useState<string[]>(series.map((s) => s.key));

    // Excel (CSV): ang Case Log na tugma sa napiling uri ng record at sa kasalukuyang filter
    const recordKeysChosen = chosen.filter((k) => k in KEY_TO_SOURCE);
    function downloadExcel(keys: string[] = recordKeysChosen) {
        if (keys.length === 0) return;
        const sources = keys.map((k) => KEY_TO_SOURCE[k]);
        const header = ["Date", "Record Type", "Patient Type", "ID Number", "Name", "Complaint / Report", "Staff", "Status", "Reference"];
        const lines = rows
            .filter((r) => sources.includes(r.source))
            .map((r) =>
                [
                    r.date,
                    SOURCE_LABEL[r.source],
                    r.patient_type === "employee" ? "Employee" : "Student",
                    r.id_number,
                    r.name,
                    r.complaint,
                    r.staff,
                    r.status,
                    r.reference,
                ]
                    .map(csvCell)
                    .join(","),
            );
        // BOM sa unahan para tama ang UTF-8 (ñ, Tagalog) kapag binuksan sa Excel
        const csv = "\uFEFF" + [header.map(csvCell).join(","), ...lines].join("\r\n");
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = `${fileName}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        setOpen(false);
    }

    // Isara kapag nag-click sa labas o pinindot ang Esc
    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent | TouchEvent) => {
            if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
        document.addEventListener("mousedown", onDown);
        document.addEventListener("touchstart", onDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onDown);
            document.removeEventListener("touchstart", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    const toggle = (key: string) =>
        setChosen((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));

    function download() {
        if (chosen.length === 0) return;
        setOpen(false);

        // Itago sa report ang hindi napili:
        //   - linya sa graph at legend, hanay sa Case Log Summary
        //   - "Total" kapag hindi lahat ang napili
        //   (Laging kasama ang Illness Breakdown, pati sa Dentist)
        // Lahat ng uri sa report; itatago ang hindi napili O hindi pinapayagan sa role (hal. Dental sa Doctor)
        // Case Log: sariling seksyon sa report. Kung Case Log lang ang napili, iyon lang ang iimprenta.
        const caseLog = chosen.includes("caselog");
        const recordsChosen = chosen.filter((k) => k !== "caselog");
        const root = document.documentElement;
        if (caseLog) root.classList.add(recordsChosen.length === 0 ? "print-caselog" : "print-with-caselog");

        const hide = ALL_KEYS.filter((k) => !chosen.includes(k));
        if (RECORD_KEYS.some((k) => !chosen.includes(k))) hide.push("all");
        const style = document.createElement("style");
        style.textContent = hide.map((k) => `#illness-report [data-series="${k}"]{display:none !important}`).join("\n");
        document.head.appendChild(style);

        // Ito ang magiging pangalan ng PDF file
        const previous = document.title;
        const only = chosen.length < ALL_KEYS.length + (series.some((s) => s.key === "caselog") ? 1 : 0) ? ` (${series.filter((s) => chosen.includes(s.key)).map((s) => s.label).join(", ")})` : "";
        document.title = `${fileName}${only}`;

        const restore = () => {
            root.classList.remove("print-caselog", "print-with-caselog");
            document.title = previous;
            style.remove();
            window.removeEventListener("afterprint", restore);
        };
        window.addEventListener("afterprint", restore);
        // Hintayin munang mailapat ang style bago mag-print
        window.setTimeout(() => window.print(), 50);
    }

    return (
        <div ref={boxRef} className="relative print:hidden">
            <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#15664f] px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#10523f]"
            >
                <Download className="h-4 w-4" />
                Download Report
                <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>

            {open && (
                <div className="absolute left-0 z-50 mt-2 w-[min(16rem,calc(100vw-2rem))] rounded-xl sm:left-auto sm:right-0 border border-[#dcebe3] bg-white p-3 shadow-lg shadow-[#15664f]/10">
                    <p className="px-1 text-sm font-semibold text-gray-900">Include in report</p>
                    <ul className="mt-2 space-y-1">
                        {series.map((s) => {
                            const on = chosen.includes(s.key);
                            return (
                                <li key={s.key}>
                                    <button
                                        type="button"
                                        role="checkbox"
                                        aria-checked={on}
                                        onClick={() => toggle(s.key)}
                                        className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm text-gray-900 hover:bg-[#f6faf8]"
                                    >
                                        <span
                                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 ${on ? "border-[#15664f] bg-[#15664f] text-white" : "border-gray-300 bg-white"
                                                }`}
                                        >
                                            {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                                        </span>
                                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                                        {s.label}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                    {chosen.length === 0 && <p className="mt-1 px-1 text-sm text-red-600">Choose at least one.</p>}
                    <button
                        type="button"
                        onClick={download}
                        disabled={chosen.length === 0}
                        className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#15664f] text-sm font-semibold text-white hover:bg-[#10523f] disabled:opacity-50"
                    >
                        <Download className="h-4 w-4" />
                        Download
                    </button>
                    <button
                        type="button"
                        onClick={() => downloadExcel()}
                        disabled={recordKeysChosen.length === 0}
                        className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#15664f] bg-white text-sm font-semibold text-[#15664f] hover:bg-[#f6faf8] disabled:opacity-50"
                    >
                        <Download className="h-4 w-4" />
                        Download Excel
                    </button>
                    {recordKeysChosen.length === 0 && (
                        <p className="mt-1 px-1 text-xs text-gray-500">Pumili ng kahit isang uri ng record para sa Excel.</p>
                    )}
                </div>
            )}
        </div>
    );
}