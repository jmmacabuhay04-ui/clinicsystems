// Mga program na ipinapakita sa Program dropdown, ayon sa napiling grade o level.
import { categoryOfGrade, type AcademicCategory } from "@/lib/academic";

export type ProgramPair = { grade: string; program: string };

const gradeKey = (v: string) => v.trim().toLowerCase().replace(/^grade\s*/, "");

/**
 * Kung may napiling grade: program ng mga estudyante sa grade na iyon.
 * Kung level lang: program ng mga estudyante sa level na iyon.
 * Kung wala: lahat ng program.
 */
export function programsFor(pairs: ProgramPair[], level: AcademicCategory | null, grade: string): string[] {
    const set = new Set<string>();
    for (const p of pairs) {
        if (grade) {
            if (gradeKey(p.grade) !== gradeKey(grade)) continue;
        } else if (level && categoryOfGrade(p.grade) !== level) {
            continue;
        }
        set.add(p.program);
    }
    return [...set].sort((a, b) => a.localeCompare(b));
}