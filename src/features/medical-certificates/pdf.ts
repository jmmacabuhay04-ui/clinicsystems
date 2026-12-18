// PDF na walang external library (Letter, Helvetica). Gumuguhit ng design na tugma sa print copy
// (certificate-print-sheet.tsx): logo, header, pill na title, mga talata, cross, at wave.
// ASCII lang ang text; ang ibang character ay papalitan ng "?".

export type ClinicCertificateData = {
    name: string;
    ageSex: string;
    issued: string;
    diagnosis: string;
    purpose: string;
    remarks: string;
    specialty: string;
};

export type PdfImage = { jpeg: Buffer; width: number; height: number };

type Run = { text: string; bold?: boolean };
type Rgb = [number, number, number];

const PAGE_W = 612; // Letter
const PAGE_H = 792;
const M = 36; // margin sa kaliwa at kanan
const CONTENT_W = PAGE_W - M * 2;
const GREEN: Rgb = [21 / 255, 102 / 255, 79 / 255]; // #15664f
const DARK_GREEN: Rgb = [16 / 255, 82 / 255, 63 / 255]; // #10523f
const GRAY: Rgb = [55 / 255, 65 / 255, 81 / 255]; // #374151
const MINT: Rgb = [127 / 255, 193 / 255, 166 / 255]; // #7fc1a6
const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [1, 1, 1];

function ascii(s: string): string {
    return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\x20-\x7e]/g, "?");
}

function escapePdf(s: string): string {
    return s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

// Eksaktong lapad ng bawat character sa Helvetica at Helvetica-Bold (ASCII 32-126, per 1000 em).
const W_REG = [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556,
    278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667,
    611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833,
    556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];
const W_BOLD = [
    278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556,
    333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667,
    611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889,
    611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
];

function textWidth(s: string, size: number, bold: boolean): number {
    const table = bold ? W_BOLD : W_REG;
    let total = 0;
    for (let i = 0; i < s.length; i++) {
        const c = s.charCodeAt(i);
        total += c >= 32 && c <= 126 ? table[c - 32] : 556;
    }
    return (total / 1000) * size;
}

function measure(s: string, size: number, bold: boolean): number {
    return textWidth(ascii(s), size, bold);
}

function rgbOp(c: Rgb): string {
    return `${c.map((v) => v.toFixed(3)).join(" ")} rg`;
}

function rectOp(x: number, y: number, w: number, h: number, c: Rgb): string {
    return `${rgbOp(c)}\n${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`;
}

// Path ng rounded rectangle (walang paint operator).
function roundRectPath(x: number, y: number, w: number, h: number, r: number): string {
    const k = 0.5523 * r;
    const p = (a: number, b: number) => `${a.toFixed(2)} ${b.toFixed(2)}`;
    return [
        `${p(x + r, y)} m`,
        `${p(x + w - r, y)} l`,
        `${p(x + w - r + k, y)} ${p(x + w, y + r - k)} ${p(x + w, y + r)} c`,
        `${p(x + w, y + h - r)} l`,
        `${p(x + w, y + h - r + k)} ${p(x + w - r + k, y + h)} ${p(x + w - r, y + h)} c`,
        `${p(x + r, y + h)} l`,
        `${p(x + r - k, y + h)} ${p(x, y + h - r + k)} ${p(x, y + h - r)} c`,
        `${p(x, y + r)} l`,
        `${p(x, y + r - k)} ${p(x + r - k, y)} ${p(x + r, y)} c`,
        "h",
    ].join("\n");
}

function drawText(text: string, x: number, y: number, size: number, bold: boolean, color: Rgb, tc = 0): string {
    const t = ascii(text);
    if (!t) return "";
    return `${rgbOp(color)}\nBT /${bold ? "F2" : "F1"} ${size} Tf ${tc} Tc ${x.toFixed(2)} ${y.toFixed(2)} Td (${escapePdf(t)}) Tj ET`;
}

// Tokens ng talata (salita at espasyo) na may kanya-kanyang bold. Hinahati sa linya kapag lumampas sa maxW.
function wrapRuns(runs: Run[], size: number, maxW: number): Run[][] {
    const tokens: Run[] = [];
    for (const r of runs) {
        for (const part of ascii(r.text).split(/(\s+)/)) {
            if (part) tokens.push({ text: part, bold: r.bold });
        }
    }
    const isSpace = (t: Run) => /^\s+$/.test(t.text);
    const width = (t: Run) => textWidth(t.text, size, !!t.bold);
    const lines: Run[][] = [];
    let cur: Run[] = [];
    let curW = 0;
    const flush = () => {
        while (cur.length && isSpace(cur[cur.length - 1])) cur.pop();
        while (cur.length && isSpace(cur[0])) cur.shift();
        if (cur.length) lines.push(cur);
        cur = [];
        curW = 0;
    };
    for (const t of tokens) {
        if (isSpace(t)) {
            if (cur.length) {
                cur.push(t);
                curW += width(t);
            }
            continue;
        }
        const w = width(t);
        if (cur.length && curW + w > maxW) flush();
        cur.push(t);
        curW += w;
    }
    flush();
    return lines;
}

function runWidth(runs: Run[], size: number): number {
    return runs.reduce((s, r) => s + textWidth(r.text, size, !!r.bold), 0);
}

type ParaOpts = { size: number; lh: number; top: number; x?: number; width?: number; center?: boolean; color?: Rgb };

// Talata na nakasentro (o kaliwa). Ibinabalik ang mga operation at ang ilalim ng huling linya.
function paragraph(runs: Run[], o: ParaOpts): { ops: string[]; bottom: number } {
    const left = o.x ?? M;
    const width = o.width ?? CONTENT_W;
    const color = o.color ?? BLACK;
    const ops: string[] = [];
    let top = o.top;
    for (const line of wrapRuns(runs, o.size, width)) {
        const baseline = top - (o.lh - o.size) / 2 - o.size * 0.78;
        const w = runWidth(line, o.size);
        let x = o.center ? left + (width - w) / 2 : left;
        for (const r of line) {
            ops.push(drawText(r.text, x, baseline, o.size, !!r.bold, color));
            x += textWidth(r.text, o.size, !!r.bold);
        }
        top -= o.lh;
    }
    return { ops, bottom: top };
}

// Medical cross sa kaliwa, sobrang gaan (opacity 0.07), tulad ng preview.
function watermarkOps(): string {
    const CROSS: number[][] = [
        [38, 8], [62, 8], [62, 38], [92, 38], [92, 62], [62, 62],
        [62, 92], [38, 92], [38, 62], [8, 62], [8, 38], [38, 38],
    ];
    const pt = ([u, v]: number[]) => `${(18 + u * 2.16).toFixed(2)} ${(212 + (100 - v) * 2.16).toFixed(2)}`;
    const [first, ...rest] = CROSS;
    const path = [`${pt(first)} m`, ...rest.map((p) => `${pt(p)} l`), "h"].join("\n");
    return `q\n/GS1 gs\n${rgbOp(GREEN)}\n${path}\nf\nQ`;
}

// Dalawang alon sa ilalim ng page, tulad ng preview (viewBox 800x160 na nakaunat sa 612x168).
function waveOps(): string {
    const W = (u: number, v: number) => `${(u * (PAGE_W / 800)).toFixed(2)} ${(168 - v * (168 / 160)).toFixed(2)}`;
    const p1 = [`${W(0, 90)} m`, `${W(200, 40)} ${W(400, 140)} ${W(800, 60)} c`, `${W(800, 160)} l`, `${W(0, 160)} l`, "h"].join("\n");
    const p2 = [`${W(0, 115)} m`, `${W(250, 70)} ${W(500, 150)} ${W(800, 100)} c`, `${W(800, 160)} l`, `${W(0, 160)} l`, "h"].join("\n");
    return `q\n/GS2 gs\n${rgbOp(MINT)}\n${p1}\nf\nQ\nq\n${rgbOp(GREEN)}\n${p2}\nf\nQ`;
}

// Gumagawa ng PDF ng clinic certificate na tugma sa preview. Ang logo ay JPEG na square.
export function buildCertificatePdf(data: ClinicCertificateData, opts: { logo: PdfImage }): Buffer {
    const ops: string[] = [watermarkOps()];

    // Header: logo (bilog) + pangalan ng clinic + contact
    const LOGO = 72;
    const logoY = PAGE_H - 30 - LOGO;
    ops.push(`q\n${roundRectPath(M, logoY, LOGO, LOGO, LOGO / 2)}\nW n\n${LOGO} 0 0 ${LOGO} ${M} ${logoY} cm\n/Im1 Do\nQ`);
    const TX = M + LOGO + 15;
    ops.push(drawText("BCAS Clinic", TX, 744, 27, true, GREEN));
    ops.push(drawText("BATANGAS COLLEGE OF ARTS AND SCIENCES INC.", TX, 728, 9.5, true, DARK_GREEN));

    const right = (text: string, y: number, bold: boolean, color: Rgb, size: number) =>
        drawText(text, PAGE_W - M - measure(text, size, bold), y, size, bold, color);
    ops.push(right("Brgy. Bagongpook, 4217", 748, false, GRAY, 10.5));
    ops.push(right("(043) 756 1232", 733, false, GRAY, 10.5));
    ops.push(right(`DATE: ${data.issued}`, 718, true, GREEN, 10.5));

    // Linya sa ilalim ng header (border-b-4)
    ops.push(rectOp(M, 675, CONTENT_W, 3, GREEN));

    // Banner: pill na may "MEDICAL CERTIFICATE"
    const PILL_W = 432;
    const PILL_H = 40;
    const PILL_X = (PAGE_W - PILL_W) / 2;
    const PILL_Y = 608;
    ops.push(`${rgbOp(GREEN)}\n${roundRectPath(PILL_X, PILL_Y, PILL_W, PILL_H, PILL_H / 2)}\nf`);
    const TITLE = "MEDICAL CERTIFICATE";
    const TRACK = 3.6;
    const titleW = measure(TITLE, 18, true) + TRACK * (TITLE.length - 1);
    ops.push(drawText(TITLE, PILL_X + (PILL_W - titleW) / 2, PILL_Y + PILL_H / 2 - 6.3, 18, true, WHITE, TRACK));

    // Katawan
    let top = 578;
    const p1 = paragraph([{ text: "This is to certify that" }], { size: 13.5, lh: 22, top, center: true });
    ops.push(...p1.ops);
    top = p1.bottom - 18;

    const pn = paragraph([{ text: `Mr. / Mrs. ${data.name}`, bold: true }], {
        size: 22.5,
        lh: 30,
        top,
        center: true,
        color: DARK_GREEN,
    });
    ops.push(...pn.ops);
    const underY = pn.bottom - 7.5; // border-b-2 sa ilalim ng pangalan
    ops.push(rectOp(M, underY, CONTENT_W, 1.5, GREEN));
    top = underY - 18;

    const diagnosisRuns: Run[] = data.diagnosis
        ? [{ text: " and was diagnosed to have " }, { text: data.diagnosis, bold: true }]
        : [];
    const p2 = paragraph(
        [
            { text: "Age / Sex: " },
            { text: data.ageSex, bold: true },
            { text: " has been seen and examined on " },
            { text: data.issued, bold: true },
            ...diagnosisRuns,
            { text: "." },
        ],
        { size: 13.5, lh: 22, top, center: true },
    );
    ops.push(...p2.ops);
    top = p2.bottom - 18;

    const p3 = paragraph([{ text: "I therefore recommend " }, { text: data.remarks || "None", bold: true }, { text: "." }], {
        size: 13.5,
        lh: 22,
        top,
        center: true,
    });
    ops.push(...p3.ops);
    top = p3.bottom - 18 - 6; // pt-2

    const p4 = paragraph(
        [
            {
                text: `This certificate is being issued upon the request of the above mentioned name for ${data.purpose} (excluding legal matters).`,
            },
        ],
        { size: 12, lh: 19.5, top, center: true },
    );
    ops.push(...p4.ops);

    // Pirma: linya at specialty ng doctor, nasa kanan (w-72, pr-4)
    const SIG_W = 216;
    const SIG_X = PAGE_W - M - 12 - SIG_W;
    const sigTop = p4.bottom - 42; // pt-14
    ops.push(rectOp(SIG_X, sigTop - 1.5, SIG_W, 1.5, GREEN));
    const ps = paragraph([{ text: data.specialty.toUpperCase(), bold: true }], {
        size: 12,
        lh: 16,
        top: sigTop - 1.5 - 3, // mt-1
        x: SIG_X,
        width: SIG_W,
        center: true,
        color: DARK_GREEN,
    });
    ops.push(...ps.ops);

    ops.push(waveOps());

    const content = Buffer.from(ops.filter(Boolean).join("\n"), "latin1");

    // Bawat object ay Buffer para tama ang byte offset ng binary na larawan.
    const objects: Buffer[] = [];
    const add = (s: string) => objects.push(Buffer.from(s, "latin1"));
    add("<< /Type /Catalog /Pages 2 0 R >>");
    add("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
    add(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> /ExtGState << /GS1 7 0 R /GS2 8 0 R >> /XObject << /Im1 9 0 R >> >> >>`,
    );
    objects.push(Buffer.concat([Buffer.from(`<< /Length ${content.length} >>\nstream\n`, "latin1"), content, Buffer.from("\nendstream", "latin1")]));
    add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
    add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
    add("<< /Type /ExtGState /ca 0.07 >>");
    add("<< /Type /ExtGState /ca 0.5 >>");
    const logo = opts.logo;
    objects.push(
        Buffer.concat([
            Buffer.from(
                `<< /Type /XObject /Subtype /Image /Width ${logo.width} /Height ${logo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.jpeg.length} >>\nstream\n`,
                "latin1",
            ),
            logo.jpeg,
            Buffer.from("\nendstream", "latin1"),
        ]),
    );

    const parts: Buffer[] = [Buffer.from("%PDF-1.4\n", "latin1")];
    let pos = parts[0].length;
    const offsets: number[] = [];
    objects.forEach((body, i) => {
        offsets.push(pos);
        const chunk = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`, "latin1"), body, Buffer.from("\nendobj\n", "latin1")]);
        parts.push(chunk);
        pos += chunk.length;
    });
    let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (const off of offsets) xref += `${String(off).padStart(10, "0")} 00000 n \n`;
    xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${pos}\n%%EOF\n`;
    parts.push(Buffer.from(xref, "latin1"));
    return Buffer.concat(parts);
}