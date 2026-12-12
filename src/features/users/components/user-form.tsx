"use client";

import { useActionState, useEffect, useState } from "react";
import { UserPlus } from "lucide-react";
import { createUser, type CreateUserState } from "@/features/users/actions";
import PasswordInput from "@/components/shared/password-input";
import { ACADEMIC_CATEGORIES, ACADEMIC_CATEGORY_LABELS } from "@/lib/academic";

const initialState: CreateUserState = {};

const fieldClass =
    "h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-[#15664f] focus:ring-2 focus:ring-[#15664f]/20";

export default function UserForm({ allowAdmin = false }: { allowAdmin?: boolean }) {
    const [state, formAction, pending] = useActionState(createUser, initialState);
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
        <form
            action={formAction}
            // Nasa loob ng modal (New Account): patayo ang mga field
            className="grid gap-4"
        >
            {errorVisible && (
                <div className="col-span-full overflow-hidden rounded-lg border border-red-200 bg-red-50 text-sm text-red-700">
                    <p className="p-3">{state.error}</p>
                    <div
                        className="h-1 bg-red-500 transition-[width] duration-[3000ms] ease-linear"
                        style={{ width: barShrink ? "0%" : "100%" }}
                    />
                </div>
            )}
            {successVisible && (
                <div role="status" className="col-span-full overflow-hidden rounded-lg border border-green-200 bg-green-50 text-sm text-green-800">
                    <p className="p-3">{state.success}</p>
                    <div
                        className="h-1 bg-green-600 transition-[width] duration-[3000ms] ease-linear"
                        style={{ width: barShrink ? "0%" : "100%" }}
                    />
                </div>
            )}

            <label htmlFor="new-email" className="block space-y-1.5">
                <span className="text-sm font-semibold text-gray-800">Email Address *</span>
                <input
                    id="new-email"
                    name="email"
                    type="email"
                    placeholder="yourname@bcas.edu.ph"
                    autoComplete="off"
                    required
                    suppressHydrationWarning
                    className={fieldClass}
                />
            </label>

            <label htmlFor="new-password" className="block space-y-1.5">
                <span className="text-sm font-semibold text-gray-800">Password *</span>
                <PasswordInput
                    id="new-password"
                    name="password"
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className={fieldClass}
                />
            </label>

            <label htmlFor="role" className="block space-y-1.5">
                <span className="text-sm font-semibold text-gray-800">Role *</span>
                <select
                    id="role"
                    name="role"
                    defaultValue="doctor"
                    required
                    suppressHydrationWarning
                    className={fieldClass}
                >
                    {/* Administrator lang ang puwedeng gumawa ng Administrator */}
                    {allowAdmin && <option value="admin">Administrator</option>}
                    <option value="doctor">Doctor</option>
                    <option value="dentist">Dentist</option>
                    <option value="nurse">Nurse</option>
                    <option value="ittech">IT Technician</option>
                    <option value="academic_head">Academic Head</option>
                </select>
            </label>

            {/* Category para sa Academic Head lang (ignored kapag ibang role) */}
            <label htmlFor="academic-category" className="block space-y-1.5">
                <span className="text-sm font-semibold text-gray-800">Academic Category (Academic Head only)</span>
                <select id="academic-category" name="academicCategory" defaultValue="" suppressHydrationWarning className={fieldClass}>
                    <option value="">Select category</option>
                    {ACADEMIC_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{ACADEMIC_CATEGORY_LABELS[c]}</option>
                    ))}
                </select>
            </label>

            <button
                type="submit"
                disabled={pending}
                suppressHydrationWarning
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#15664f] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#10523f] disabled:opacity-60"
            >
                <UserPlus className="h-4 w-4" />
                {pending ? "Creating..." : "Create Account"}
            </button>
        </form>
    );
}