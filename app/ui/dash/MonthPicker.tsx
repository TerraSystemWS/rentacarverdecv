"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { currentMonth, monthLabel, shiftMonth } from "@/lib/utils/months";

// Seletor de mês do painel ("Novembro 2026 ◀ ▶"). Cada mês começa do zero; os
// anteriores ficam sempre disponíveis. value "" = "Todos os meses" (só com allowAll).

type Props = {
	value: string;
	onChange: (month: string) => void;
	allowAll?: boolean;
	className?: string;
};

let cache: Promise<string[]> | null = null;

function loadMonths(): Promise<string[]> {
	if (!cache) {
		cache = apiFetch<{ months: string[] }>(endpoints.dashboard.months)
			.then((r) => (r?.months?.length ? r.months : [currentMonth()]))
			.catch(() => {
				cache = null;
				return [currentMonth()];
			});
	}
	return cache;
}

export default function MonthPicker({ value, onChange, allowAll, className = "" }: Props) {
	const [months, setMonths] = useState<string[]>([currentMonth()]);
	const now = currentMonth();

	useEffect(() => {
		let alive = true;
		loadMonths().then((m) => alive && setMonths(m));
		return () => {
			alive = false;
		};
	}, []);

	// A lista vem do mais recente para o mais antigo; inclui sempre o mês escolhido e o atual.
	const options = Array.from(new Set([...months, now, ...(value ? [value] : [])])).sort().reverse();
	const idx = value ? options.indexOf(value) : -1;
	const older = idx >= 0 && idx < options.length - 1 ? options[idx + 1] : null;
	const newer = idx > 0 ? options[idx - 1] : null;

	const btn = "p-2 rounded-lg text-zinc-500 hover:text-primary hover:bg-zinc-100 disabled:opacity-30 disabled:hover:bg-transparent";

	return (
		<div className={`inline-flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-1 ${className}`}>
			<button type="button" className={btn} disabled={!value || !older} onClick={() => older && onChange(older)} title="Mês anterior" aria-label="Mês anterior">
				<ChevronLeft size={18} />
			</button>
			<label className="flex items-center gap-2 px-1">
				<CalendarDays size={16} className="text-primary shrink-0" />
				<select
					className="bg-transparent text-sm font-bold text-zinc-800 dark:text-zinc-100 outline-none cursor-pointer"
					value={value}
					onChange={(e) => onChange(e.target.value)}
					aria-label="Mês"
				>
					{allowAll && <option value="">Todos os meses</option>}
					{options.map((m) => (
						<option key={m} value={m}>
							{monthLabel(m)}
							{m === now ? " (mês atual)" : ""}
						</option>
					))}
				</select>
			</label>
			<button type="button" className={btn} disabled={!value || !newer} onClick={() => newer && onChange(newer)} title="Mês seguinte" aria-label="Mês seguinte">
				<ChevronRight size={18} />
			</button>
			{value && value !== now && (
				<button type="button" onClick={() => onChange(now)} className="ml-1 px-2.5 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider text-primary hover:bg-primary/10">
					Mês atual
				</button>
			)}
		</div>
	);
}

/** Lê ?mes=AAAA-MM do URL (por omissão o mês atual). */
export function monthFromUrl(fallback: string = currentMonth()): string {
	if (typeof window === "undefined") return fallback;
	const m = new URLSearchParams(window.location.search).get("mes");
	return m && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? m : fallback;
}

/** Escreve ?mes= no URL sem recarregar (link partilhável); "" remove. */
export function monthToUrl(month: string) {
	if (typeof window === "undefined") return;
	const url = new URL(window.location.href);
	if (month) url.searchParams.set("mes", month);
	else url.searchParams.delete("mes");
	window.history.replaceState(null, "", url.toString());
}

export { shiftMonth };
