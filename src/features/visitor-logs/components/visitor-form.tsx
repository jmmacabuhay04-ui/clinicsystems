"use client";

import { useActionState, useEffect, useState } from "react";
import { LogIn } from "lucide-react";
import { logVisitor, type VisitorState } from "@/features/visitor-logs/actions";
import SuggestInput from "@/components/shared/suggest-input";

const initialState: VisitorState = {};

const inputClass =
    "h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-[#15664f] focus:ring-2 focus:ring-[#15664f]/20";

// Mga karaniwang sagot. Puwede pa ring mag-type ng iba.
const COMMON_PURPOSES = [
    "Parent visit",
    "Guardian meeting",
    "Fetch student",
    "Bring medicine",
    "Follow-up consultation",
    "Inquiry",
];
const COMMON_RELATIONS = ["Parent", "Guardian", "Sibling", "Relative", "Other"];

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-gray-800">{label}</span>
            {children}
        </label>
    );
}

type Props = {
    today: string;
    timeNow: string;
};

export default function VisitorForm({ today, timeNow }: Props) {
    const [state, formAction, pending] = useActionState(logVisitor, initialState);
    // Error at success: 3 segundo lang, may guhit sa ilalim na lumiliit habang nawawala.
    // Sinusubaybayan kung aling state ang natapos na (hindi na kailangan ng setState sa effect body).
    const [hiddenFor, setHiddenFor] = useState<unknown>(null);
    const [shrinkFor, setShrinkFor] = useState<unknown>(null);
    useEffect(() => {
        if (!state.error && !state.success) return;
        const start = setTimeout(() => setShrinkFor(state), 30);
        const hide = setTimeout(() => setHiddenFor(state), 3000);
        return () => {
            clearTimeout(start);
            clearTimeout(hide);
        };
    }, [state]);
    const errorVisible = !!state.error && hiddenFor !== state;
    const successVisible = !!state.success && !state.error && hiddenFor !== state;
    const barShrink = shrinkFor === state;
    // Nadadagdagan bawat submit, para lumabas ulit ang 3-second message
    // at para malinis ang mga field pagkatapos mag-save.
    const [submitKey, setSubmitKey] = useState(0);

    return (
        <form
            action={(formData) => {
                setSubmitKey((k) => k + 1);
                formAction(formData);
            }}
            className="space-y-5"
        >
            {state.error && errorVisible && (
                <div className="overflow-hidden rounded-lg border border-red-200 bg-red-50 text-sm text-red-700">
                    <p className="p-3">{state.error}</p>
                    <div
                        className="h-1 bg-red-500 transition-[width] duration-[3000ms] ease-linear"
                        style={{ width: barShrink ? "0%" : "100%" }}
                    />
                </div>
            )}
            {successVisible && (
                <div role="status" className="overflow-hidden rounded-lg border border-green-200 bg-green-50 text-sm text-green-800">
                    <p className="p-3">{state.success}</p>
                    <div
                        className="h-1 bg-green-600 transition-[width] duration-[3000ms] ease-linear"
                        style={{ width: barShrink ? "0%" : "100%" }}
                    />
                </div>
            )}

            <Field label="Visitor Name *">
                <input
                    name="visitorName"
                    placeholder="Enter visitor name"
                    maxLength={100}
                    required
                    autoComplete="off"
                    suppressHydrationWarning
                    className={inputClass}
                />
            </Field>

            <Field label="Purpose of Visit *">
                <SuggestInput
                    key={`purpose-${submitKey}`}
                    name="purpose"
                    suggestions={COMMON_PURPOSES.map((p) => ({ value: p }))}
                    placeholder="Select or type the purpose..."
                    maxLength={150}
                    required
                    className={inputClass}
                />
            </Field>

            <Field label="Relation to Student">
                <SuggestInput
                    key={`relation-${submitKey}`}
                    name="relation"
                    suggestions={COMMON_RELATIONS.map((r) => ({ value: r }))}
                    placeholder="Select or type the relation..."
                    maxLength={50}
                    className={inputClass}
                />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Date *">
                    <input
                        name="visitDate"
                        type="date"
                        defaultValue={today}
                        required
                        suppressHydrationWarning
                        className={inputClass}
                    />
                </Field>

                <Field label="Time In *">
                    <input
                        name="timeIn"
                        type="time"
                        defaultValue={timeNow}
                        required
                        suppressHydrationWarning
                        className={inputClass}
                    />
                </Field>
            </div>

            <button
                type="submit"
                disabled={pending}
                suppressHydrationWarning
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#15664f] text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#10523f] disabled:opacity-60"
            >
                <LogIn className="h-4 w-4" />
                {pending ? "Saving..." : "Log Visitor"}
            </button>
        </form>
    );
}