"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, deleteSession } from "@/lib/auth/session";
import { startTwoFactor } from "@/lib/auth/two-factor";
import { createStudentSession } from "@/lib/auth/student-session";
import { createEmployeeSession } from "@/lib/auth/employee-session";
import {
    getClientIp,
    checkLoginAllowed,
    recordLoginFailure,
    clearLoginFailures,
    LOCK_MINUTES,
} from "@/lib/auth/login-guard";

// error = mali ang login (mananatili sa form)
// to    = tama ang login: ang page na pupuntahan (ipapakita muna ang loading screen)
export type LoginState = { error?: string; to?: string } | undefined;

function deviceFrom(ua: string) {
    const browser = /Edg\//.test(ua)
        ? "Edge"
        : /Chrome\//.test(ua)
            ? "Chrome"
            : /Firefox\//.test(ua)
                ? "Firefox"
                : /Safari\//.test(ua)
                    ? "Safari"
                    : "Browser";

    const os = /Windows/.test(ua)
        ? "Windows"
        : /Android/.test(ua)
            ? "Android"
            : /iPhone|iPad/.test(ua)
                ? "iOS"
                : /Mac OS X/.test(ua)
                    ? "macOS"
                    : /Linux/.test(ua)
                        ? "Linux"
                        : "Unknown OS";

    return `${browser} · ${os}`;
}

async function log(username: string, status: string, device: string) {
    try {
        await prisma.$executeRaw`
      INSERT INTO login_logs (username, status, device)
      VALUES (${username}, ${status}, ${device})
    `;
    } catch (err) {
        console.error("Login log error:", err);
    }
}

type StudentRow = {
    student_id: number;
    student_number: string;
    password: string;
    must_change_password: boolean;
};

type EmployeeRow = {
    employee_id: number;
    employee_number: string;
    password: string;
    must_change_password: boolean;
};

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
    const identifier = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    if (!identifier || !password) return { error: "Enter your email or ID number and password." };

    const headerList = await headers();
    const device = deviceFrom(headerList.get("user-agent") ?? "");
    const ip = await getClientIp();

    const guard = await checkLoginAllowed(identifier, ip);
    if (guard.blocked) {
        await log(identifier, "blocked", device);
        return { error: guard.message };
    }

    let staff: Awaited<ReturnType<typeof prisma.user.findUnique>> = null;
    let student: StudentRow | undefined;
    let employee: EmployeeRow | undefined;

    try {
        const [staffRow, studentRows, employeeRows] = await Promise.all([
            prisma.user.findUnique({ where: { username: identifier.toLowerCase() } }),
            prisma.$queryRaw<StudentRow[]>`
                SELECT student_id, student_number, password, must_change_password
                FROM students
                WHERE student_number = ${identifier} AND archived_at IS NULL
                LIMIT 1
            `,
            prisma.$queryRaw<EmployeeRow[]>`
                SELECT employee_id, employee_number, password, must_change_password
                FROM employees
                WHERE employee_number = ${identifier} AND archived_at IS NULL
                LIMIT 1
            `,
        ]);
        staff = staffRow;
        student = studentRows[0];
        employee = employeeRows[0];
    } catch (err) {
        console.error("Login lookup error:", err);
        return { error: "Something went wrong. Please try again later." };
    }

    const staffOk = staff ? await bcrypt.compare(password, staff.password) : false;
    const studentOk = student ? await bcrypt.compare(password, student.password) : false;
    const employeeOk = employee ? await bcrypt.compare(password, employee.password) : false;

    if (!staffOk && !studentOk && !employeeOk) {
        // Naka-deactivate na account: sinasabi lang kapag tama ang password (kaya hindi malalaman ng iba)
        const [archivedStudent, archivedEmployee] = await Promise.all([
            prisma.$queryRaw<{ password: string }[]>`
                SELECT password FROM students
                WHERE student_number = ${identifier} AND archived_at IS NOT NULL
                LIMIT 1
            `,
            prisma.$queryRaw<{ password: string }[]>`
                SELECT password FROM employees
                WHERE employee_number = ${identifier} AND archived_at IS NOT NULL
                LIMIT 1
            `,
        ]);
        const archivedHash = archivedStudent[0]?.password ?? archivedEmployee[0]?.password;
        if (archivedHash && (await bcrypt.compare(password, archivedHash))) {
            await log(identifier, "blocked", device);
            return { error: "This account has been deactivated. Please contact the Bcas Care  to reactivate it." };
        }

        const left = await recordLoginFailure(identifier, ip);
        await log(identifier, "failed", device);

        // Iisang mensahe kahit mali ang email/ID o ang password (hindi malalaman kung may account)
        return {
            error:
                left > 0
                    ? `Your email and password do not match. Please try again. ${left} attempt${left === 1 ? "" : "s"} left before this account is locked.`
                    : `Your email and password do not match. This account is now locked for ${LOCK_MINUTES} minutes.`,
        };
    }

    await clearLoginFailures(identifier, ip);
    await log(identifier, "success", device);

    if (staffOk && staff) {
        // Two-Factor: naka-on sa Settings -> code muna sa email bago makapasok
        if (staff.two_factor) {
            try {
                await startTwoFactor(staff);
            } catch (err) {
                console.error("2FA code could not be sent:", err);
                return { error: "Could not send your sign-in code. Please try again later." };
            }
            return { to: "/two-factor" };
        }

        await createSession(
            { userId: staff.user_id, username: staff.username, role: staff.role },
            // Kapareho ng sliding session (30 min na cookie, 15 min na idle logout sa browser)
            30
        );
        return { to: "/dashboard" };
    }

    if (studentOk && student) {
        await createStudentSession({
            userId: student.student_id,
            username: student.student_number,
            role: "student",
            mustChangePassword: student.must_change_password,
        });
        return { to: "/student/dashboard" };
    }

    if (employeeOk && employee) {
        await createEmployeeSession({
            employeeId: employee.employee_id,
            employeeNumber: employee.employee_number,
            mustChangePassword: employee.must_change_password,
        });
        return { to: "/employee/dashboard" };
    }

    return { error: "Something went wrong. Please try again later." };
}

export async function logout() {
    await deleteSession();
    redirect("/login");
}   