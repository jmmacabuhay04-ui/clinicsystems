"use client";

import { useState } from "react";
import { PieChart } from "lucide-react";

/** direct = case report na hindi galing sa clinic visit (ginagamit sa "All" para walang doble) */
export type ReasonData = { label: string; clinic: number; dental: number; reports: number; direct?: number };
type Kind = "all" | "clinic" | "dental" | "reports";

// Kulay ng bawat dahilan sa donut (magkakaiba; gray = "Others")
const COLORS = ["#15664f", "#f59e0b", "#3b82f6", "#e11d48", "#9ca3af"];

const TAB_LABEL: Record<Kind, string> = { all: "All", clinic: "Clinic", dental: "Dental", reports: "Case Reports" };

// All tab: kulay ayon sa uri ng record. Clinic = berde, Case Reports = asul, Dental = dilaw.
const SOURCE_COLORS: Record<"clinic" | "dental" | "reports", string> = { clinic: "#15664f", reports: "#3b82f6", dental: "#eab308" };

// Visit Reasons na may tabs: All | Clinic | Dental | Case Reports.
// Bawat tab: donut + listahan ng dahilan para sa uring iyon lang.
export default function ReasonTabs({
    reasons,
    kinds,
    emptyText,
    accent = "green",
}: {
    reasons: ReasonData[];
    kinds: ("clinic" | "dental" | "reports")[];
    emptyText: string;
    /** Dentist: yellow ang donut at total */
    accent?: "green" | "yellow";
}) {
    const palette = accent === "yellow" ? ["#eab308", "#15664f", "#3b82f6", "#e11d48", "#9ca3af"] : COLORS;
    const totalClass = accent === "yellow" ? "text-yellow-600" : "text-[#15664f]";
    const tabs: Kind[] = kinds.length > 1 ? ["all", ...kinds] : kinds;
    const [tab, setTab] = useState<Kind>(tabs[0] ?? "all");

    const countOf = (r: ReasonData, k: Kind) =>
        k === "all"
            ? // All: clinic + dental + case report na hindi galing sa visit (nasa Clinic na ang iba)
            kinds.reduce((sum, x) => sum + (x === "reports" && kinds.includes("clinic") ? (r.direct ?? r.reports) : r[x]), 0)
            : r[k];

    const list = reasons
        .map((r) => ({ label: r.label, value: countOf(r, tab) }))
        .filter((r) => r.value > 0)
        .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));

    // Top 4 + "Others"
    const top = list.slice(0, 4);
    const othersValue = list.slice(4).reduce((sum, r) => sum + r.value, 0);
    const segments = [
        ...top.map((r, i) => ({ ...r, color: palette[i] })),
        ...(othersValue > 0 ? [{ label: "Others", value: othersValue, color: palette[4] }] : []),
    ];
    // All: hati-hati ayon sa uri (clinic / case report / dental), hindi ayon sa dahilan
    const sourceValue = (r: ReasonData, k: "clinic" | "dental" | "reports") =>
        k === "reports" && kinds.includes("clinic") ? (r.direct ?? r.reports) : r[k];
    const sourceSegments = kinds
        .map((k) => ({ label: TAB_LABEL[k], value: reasons.reduce((sum, r) => sum + sourceValue(r, k), 0), color: SOURCE_COLORS[k] }))
        .filter((x) => x.value > 0);
    const shown = tab === "all" ? sourceSegments : segments;
    const total = shown.reduce((sum, s) => sum + s.value, 0);

    const R = 42;
    const C = 2 * Math.PI * R;
    // Posisyon ng bawat arc: kinukuha sa naunang arc (walang binabago sa labas ng loop)
    const arcs = shown.reduce<(typeof shown[number] & { len: number; offset: number })[]>((acc, s) => {
        const prev = acc[acc.length - 1];
        const offset = prev ? prev.offset + prev.len : 0;
        const len = total ? (s.value / total) * C : 0;
        return [...acc, { ...s, len, offset }];
    }, []);

    return (
        <div>
            {tabs.length > 1 && (
                <div className="mb-4 flex gap-1 rounded-xl bg-[#f6faf8] p-1" role="tablist">
                    {tabs.map((k) => (
                        <button
                            key={k}
                            type="button"
                            role="tab"
                            aria-selected={tab === k}
                            onClick={() => setTab(k)}
                            className={`min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-sm font-medium transition ${tab === k ? "bg-[#15664f] text-white shadow-sm" : "text-gray-600 hover:bg-white hover:text-[#15664f]"
                                }`}
                        >
                            {TAB_LABEL[k]}
                        </button>
                    ))}
                </div>
            )}

            {total === 0 ? (
                <div className="flex flex-col items-center py-8 text-center">
                    <PieChart className="h-10 w-10 text-[#15664f]/30" />
                    <p className="mt-2 text-sm text-gray-600">{emptyText}</p>
                </div>
            ) : (
                <div className="flex flex-col items-center gap-5 sm:flex-row lg:flex-col 2xl:flex-row">
                    <div className="relative h-36 w-36 shrink-0 select-none">
                        <svg viewBox="0 0 120 120" className="h-full w-full" role="img" aria-label={`Visit reasons: ${TAB_LABEL[tab]}`}>
                            <circle cx={60} cy={60} r={R} fill="none" stroke="#f1f5f3" strokeWidth={18} />
                            <g transform="rotate(-90 60 60)">
                                {arcs.map((a) => (
                                    <circle
                                        key={a.label}
                                        cx={60}
                                        cy={60}
                                        r={R}
                                        fill="none"
                                        stroke={a.color}
                                        strokeWidth={18}
                                        strokeDasharray={`${a.len} ${C - a.len}`}
                                        strokeDashoffset={-a.offset}
                                    >
                                        <title>{`${a.label}: ${a.value}`}</title>
                                    </circle>
                                ))}
                            </g>
                        </svg>
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-sm text-gray-600">Total</span>
                            <span className={`text-2xl font-bold leading-tight ${totalClass}`}>{total}</span>
                        </div>
                    </div>

                    <ul className="w-full min-w-0 space-y-2.5 text-sm">
                        {shown.map((s) => (
                            <li key={s.label} className="flex items-center justify-between gap-3">
                                <span className="flex min-w-0 items-center gap-2 text-gray-600">
                                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                                    <span className="truncate capitalize" title={s.label}>
                                        {s.label}
                                    </span>
                                </span>
                                <span className="shrink-0 font-semibold text-gray-900">{s.value}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}