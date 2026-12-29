import { redirect } from "next/navigation";
import { ChevronDown, Eye, FileText } from "lucide-react";
import { getEmployeeSession } from "@/lib/auth/employee-session";
import EmployeeNav from "@/components/layout/employee-nav";
import ListPagination from "@/components/shared/list-pagination";
import { getEmployee, getEmployeeCertificates, formatDate, initialsOf } from "@/features/employee-portal/data";

const card = "rounded-xl border-2 border-[#cfe5d9] bg-white shadow-md shadow-[#15664f]/10";

export default async function EmployeeCertificatesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
    const { page: pageParam } = await searchParams;
    const PAGE_SIZE = 5;
    const session = await getEmployeeSession();
    if (!session) redirect("/employee/login");

    const person = await getEmployee(Number(session.employeeId));
    if (!person) redirect("/employee/login");

    const fullName = `${person.first_name} ${person.last_name}`;
    const allCertificates = await getEmployeeCertificates(person.employee_id);
    const totalPages = Math.max(1, Math.ceil(allCertificates.length / PAGE_SIZE));
    const page = Math.min(Math.max(1, Number(pageParam) || 1), totalPages);
    const certificates = allCertificates.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    return (
        <div className="min-h-screen bg-[#e7f3e2]">
            <EmployeeNav fullName={fullName} initials={initialsOf(person.first_name, person.last_name)} />

            <main className="mx-auto max-w-5xl space-y-6 p-4 pb-10 md:p-6">
                <div>
                    <h1 className="text-2xl font-bold text-[#10523f] md:text-3xl">Medical Certificates</h1>
                    <p className="text-sm text-gray-600">Medical certificates uploaded for you by the bcas care.</p>
                </div>

                <section className="space-y-4">
                    {certificates.length === 0 && (
                        <div className="flex flex-col items-center rounded-xl border-2 border-dashed border-[#cfe5d9] bg-white p-10 text-center">
                            <FileText className="h-10 w-10 text-[#15664f]/30" />
                            <p className="mt-3 font-semibold text-gray-800">No medical certificates yet</p>
                            <p className="mt-1 text-sm text-gray-600">Your medical certificates will appear here once uploaded.</p>
                        </div>
                    )}

                    <div className="space-y-3">
                        {certificates.map((c) => (
                            <details key={c.id} className={`${card} group overflow-hidden`}>
                                <summary className="flex cursor-pointer list-none items-center gap-4 p-4 hover:bg-[#f6faf8] md:p-5 [&::-webkit-details-marker]:hidden">
                                    <span className="shrink-0 rounded-full bg-[#e8f3ef] p-2 text-[#15664f]">
                                        <FileText className="h-4 w-4" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-semibold text-gray-900">{c.file_name}</p>
                                        <p className="text-sm text-gray-600">Uploaded {formatDate(c.created_at, "short")}</p>
                                    </div>
                                    <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[#15664f]">
                                        <span className="hidden sm:inline group-open:hidden">View details</span>
                                        <span className="hidden sm:group-open:inline">Hide</span>
                                        <ChevronDown className="h-5 w-5 transition-transform group-open:rotate-180" />
                                    </span>
                                </summary>

                                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 p-4 md:p-5">
                                    <p className="text-sm text-gray-600">Uploaded {formatDate(c.created_at, "long")}</p>
                                    <a
                                        href={`/api/employee-portal/certificate?id=${c.id}&inline=1`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15664f] hover:underline"
                                    >
                                        <Eye className="h-4 w-4" />
                                        View certificate
                                    </a>
                                </div>
                            </details>
                        ))}
                    </div>
                </section>
                {allCertificates.length > PAGE_SIZE && (
                    <ListPagination
                        page={page}
                        totalPages={totalPages}
                        total={allCertificates.length}
                        pageSize={PAGE_SIZE}
                        hrefFor={(p) => `/employee/certificates?page=${p}`}
                    />
                )}
            </main>
        </div>
    );
}