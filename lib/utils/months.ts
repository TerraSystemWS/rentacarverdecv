// Vista por mês do painel: "2026-11" ⇄ "Novembro 2026", mês atual em hora de Cabo Verde.
import { CV_TIME_ZONE } from "./cvTime";

export const MONTH_NAMES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export function currentMonth(): string {
	return new Intl.DateTimeFormat("en-CA", { timeZone: CV_TIME_ZONE, year: "numeric", month: "2-digit" }).format(new Date()).slice(0, 7);
}

export function isMonth(v: string | null | undefined): v is string {
	return !!v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
}

export function monthLabel(m: string): string {
	const [y, mm] = m.split("-").map(Number);
	return `${MONTH_NAMES[mm - 1]} ${y}`;
}

export function shiftMonth(m: string, delta: number): string {
	const [y, mm] = m.split("-").map(Number);
	const d = new Date(Date.UTC(y, mm - 1 + delta, 1));
	return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Primeiro e último dia do mês ("2026-11-01", "2026-11-30"). */
export function monthDays(m: string): { from: string; to: string } {
	const [y, mm] = m.split("-").map(Number);
	const last = new Date(Date.UTC(y, mm, 0)).getUTCDate();
	return { from: `${m}-01`, to: `${m}-${String(last).padStart(2, "0")}` };
}
