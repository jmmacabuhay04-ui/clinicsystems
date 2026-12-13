// 2-day hold ng clinic certificate bago ma-release (View/Download).
// Nasa hiwalay na module para hindi tinatawag ang Date.now() direkta sa loob ng component render.

export const CLINIC_RELEASE_HOLD_MS = 1 * 24 * 60 * 60 * 1000;

/** Petsa kung kailan ma-rerelease ang clinic certificate na na-issue sa `createdAt`. */
export function clinicReleaseAt(createdAt: Date): Date {
    return new Date(createdAt.getTime() + CLINIC_RELEASE_HOLD_MS);
}

/** Naka-hold pa ba (hindi pa lumilipas ang release date)? */
export function isReleaseLocked(release: Date | null): boolean {
    return release !== null && release.getTime() > Date.now();
}