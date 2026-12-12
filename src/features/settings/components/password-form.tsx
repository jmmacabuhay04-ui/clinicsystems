"use client";

import { useActionState, useEffect, useState } from "react";
import { KeyRound } from "lucide-react";
import { changePassword, type PasswordState } from "@/features/settings/actions";
import PasswordInput from "@/components/shared/password-input";

const initialState: PasswordState = {};

const inputClass =
    "h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-[#15664f] focus:ring-2 focus:ring-[#15664f]/20";

export default function PasswordForm() {
    const [state, formAction, pending] = useActionState(changePassword, initialState);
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

    return (
        <form action={formAction} className="space-y-4">
            {errorVisible && (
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

            <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-gray-800">Current Password</span>
                <PasswordInput
                    name="current"
                    placeholder="Enter current password"
                    autoComplete="current-password"
                    required
                    className={inputClass}
                />
            </label>

            <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-gray-800">New Password</span>
                <PasswordInput
                    name="next"
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className={inputClass}
                />
            </label>

            <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-gray-800">Confirm New Password</span>
                <PasswordInput
                    name="confirm"
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className={inputClass}
                />
            </label>

            <p className="text-xs text-gray-500">Use at least 8 characters. Mixing letters, numbers, and symbols is safer.</p>

            <button
                type="submit"
                disabled={pending}
                suppressHydrationWarning
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#15664f] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#10523f] disabled:opacity-60 sm:w-auto"
            >
                <KeyRound className="h-4 w-4" />
                {pending ? "Updating..." : "Update Password"}
            </button>
        </form>
    );
}