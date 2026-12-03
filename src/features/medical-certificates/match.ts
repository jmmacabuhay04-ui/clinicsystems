// Tinitingnan kung tugma ang file name sa pangalan ng estudyante.
// Tugma kung nasa file name ang LAHAT ng salita ng first name at last name (buong pangalan).
// Hal. "Joross Dela Vega" -> dapat nasa file name ang "joross", "dela", at "vega".
function words(s: string) {
    return ` ${s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
}

export function fileNameMatchesStudent(fileName: string, firstName: string, lastName: string): boolean {
    // Tugma din kung dikit-dikit ang pangalan (hal. "jorossdelavega.pdf")
    const compact = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
    const fullCompact = compact(`${firstName}${lastName}`);
    if (fullCompact && compact(fileName).includes(fullCompact)) return true;

    const file = words(fileName);
    const needed = `${words(firstName)} ${words(lastName)}`.trim().split(/\s+/).filter(Boolean);
    if (needed.length === 0) return false;
    return needed.every((w) => file.includes(` ${w} `));
}