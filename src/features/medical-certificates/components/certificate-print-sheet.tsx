import Image from "next/image";
import { CalendarDays, MapPin, Phone } from "lucide-react";

export type CertificateData = {
    name: string;
    ageSex: string;
    category: string;
    issued: string;
    diagnosis: string;
    purpose: string;
    remarks: string;
    specialty: string;
};

// Print copy ng clinic certificate (Letter / bond paper). Nakatago sa screen, lumalabas lang sa print.
// preview=true: nakikita sa screen (view lang, walang print).
export default function CertificatePrintSheet({ data, preview = false }: { data: CertificateData; preview?: boolean }) {
    return (
        <div
            id="clinic-certificate-print"
            className={
                preview
                    ? "relative mx-auto flex min-h-[11in] w-full max-w-[8.5in] flex-col overflow-hidden bg-white text-black"
                    : "relative hidden min-h-[9.4in] flex-col overflow-hidden text-black print:flex"
            }
        >
            <style>{`@media print {
                @page { size: letter; margin: 0.75in; }
                html, body { height: 0 !important; overflow: hidden !important; }
                body * { visibility: hidden; }
                #clinic-certificate-print, #clinic-certificate-print * { visibility: visible; }
                #clinic-certificate-print { position: fixed; left: 0; top: 0; width: 100%; }
            }`}</style>

            {/* Watermark: medical cross sa gitna sa kaliwa */}
            <svg aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute left-6 top-[46%] h-72 w-72 opacity-[0.07]">
                <path d="M38 8h24v30h30v24H62v30H38V62H8V38h30z" fill="#15664f" />
            </svg>

            <div className="relative z-10 flex flex-1 flex-col px-6 pb-40 pt-8 sm:px-12 sm:pt-10">
                {/* Header: logo, pangalan ng clinic, contact (stacked sa maliit na screen, row sa mas malaki) */}
                <header className="flex flex-col items-start gap-4 border-b-4 border-[#15664f] pb-5 sm:flex-row sm:items-center sm:gap-5">
                    <Image
                        src="/bcas.jpg"
                        alt="BCAS logo"
                        width={96}
                        height={96}
                        loading="eager"
                        className="h-20 w-20 shrink-0 rounded-full object-cover sm:h-24 sm:w-24"
                    />
                    <div className="min-w-0 flex-1">
                        <h2 className="text-3xl font-extrabold leading-none text-[#15664f] sm:text-4xl">BCAS Care</h2>
                        <p className="mt-1 text-sm font-semibold uppercase tracking-wide text-[#10523f]">
                            Batangas College of Arts and Sciences Inc.
                        </p>
                    </div>
                    <div className="w-full shrink-0 space-y-1 text-left text-sm text-gray-700 sm:w-auto sm:text-right">
                        <p className="flex items-center justify-start gap-2 sm:justify-end">
                            <MapPin className="h-4 w-4 shrink-0 text-[#15664f]" />
                            Brgy. Bagongpook, 4217
                        </p>
                        <p className="flex items-center justify-start gap-2 sm:justify-end">
                            <Phone className="h-4 w-4 shrink-0 text-[#15664f]" />
                            (043) 756 1232
                        </p>
                        <p className="flex items-center justify-start gap-2 pt-1 font-semibold text-[#15664f] sm:justify-end">
                            <CalendarDays className="h-4 w-4 shrink-0" />
                            DATE: {data.issued}
                        </p>
                    </div>
                </header>

                {/* Banner */}
                <div className="mx-auto mt-8 w-full rounded-full bg-[#15664f] px-4 py-3 text-center sm:w-4/5">
                    <h1 className="text-lg font-bold tracking-[0.1em] text-white sm:text-2xl sm:tracking-[0.2em]">MEDICAL CERTIFICATE</h1>
                </div>

                {/* Katawan */}
                <div className="mt-10 space-y-6 text-center text-[18px] leading-relaxed">
                    <p>This is to certify that</p>
                    <p className="border-b-2 border-[#15664f] pb-2 text-3xl font-bold text-[#10523f]">
                        Mr. / Mrs. {data.name}
                    </p>
                    <p>
                        Age / Sex: <span className="font-semibold">{data.ageSex}</span> has been seen and examined on{" "}
                        <span className="font-semibold">{data.issued}</span>
                        {data.diagnosis ? (
                            <>
                                {" "}and was diagnosed to have <span className="font-semibold">{data.diagnosis}</span>
                            </>
                        ) : null}
                        .
                    </p>
                    <p>
                        I therefore recommend <span className="font-semibold">{data.remarks || "None"}</span>.
                    </p>
                    <p className="pt-2 text-base">
                        This certificate is being issued upon the request of the above mentioned name for {data.purpose} (excluding
                        legal matters).
                    </p>
                </div>

                {/* Pirma: specialty ng doctor */}
                <div className="flex justify-end pr-4 pt-14">
                    <div className="w-72 text-center">
                        <div className="border-t-2 border-[#15664f]" />
                        <p className="mt-1 text-base font-bold uppercase text-[#10523f]">{data.specialty}</p>
                    </div>
                </div>
            </div>

            {/* Wave sa ilalim */}
            <svg aria-hidden viewBox="0 0 800 160" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 h-56 w-full">
                <path d="M0 90 C200 40 400 140 800 60 L800 160 L0 160 Z" fill="#7fc1a6" opacity="0.5" />
                <path d="M0 115 C250 70 500 150 800 100 L800 160 L0 160 Z" fill="#15664f" />
            </svg>
        </div>
    );
}