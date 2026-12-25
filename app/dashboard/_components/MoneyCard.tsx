import type { LucideIcon } from "lucide-react";

export const cve = (v: number | null | undefined) =>
	new Intl.NumberFormat("pt-PT", { style: "currency", currency: "CVE", maximumFractionDigits: 0 }).format(v ?? 0);

/**
 * Número principal de um cartão, sempre inteiro e numa só linha: a letra
 * encolhe conforme a largura do cartão e a quantidade de algarismos.
 */
function BigValue({ text, unit, max }: { text: string; unit?: string; max: number }) {
	const ems = text.length * 0.62 + (unit ? 1.5 : 0); // largura aproximada, em "em"
	return (
		<div style={{ containerType: "inline-size" }}>
			<p
				className="font-black text-zinc-900 dark:text-zinc-50 tracking-tight whitespace-nowrap tabular-nums leading-tight"
				style={{ fontSize: `clamp(0.875rem, calc(100cqw / ${ems.toFixed(2)}), ${max}rem)` }}
			>
				{text}
				{unit && <span className="ml-[0.3em] font-bold text-zinc-400" style={{ fontSize: "0.5em" }}>{unit}</span>}
			</p>
		</div>
	);
}

export default function MoneyCard({ icon: Icon, dot, label, money, value, featured, children }: {
	icon: LucideIcon;
	dot: string;
	label: string;
	/** Valor em CVE; para outros números usar `value`. */
	money?: number | null;
	value?: string;
	/** Cartão principal: ocupa duas colunas e tem a letra maior. */
	featured?: boolean;
	children?: React.ReactNode;
}) {
	const text = value ?? new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 0, useGrouping: "always" }).format(money ?? 0);
	return (
		<div className={`card-solid min-w-0 p-5 md:p-6 border-zinc-200 dark:border-zinc-800 ${featured ? "sm:col-span-2" : ""}`}>
			<div className="flex items-start justify-between gap-3 mb-3">
				<div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500 min-w-0">
					<span className={`w-2 h-2 rounded-full shrink-0 ${dot}`}></span>
					{label}
				</div>
				<Icon className="w-5 h-5 shrink-0 text-zinc-300" aria-hidden="true" />
			</div>
			<BigValue text={text} unit={value === undefined ? "CVE" : undefined} max={featured ? 2.5 : 1.75} />
			<div className="mt-3 text-xs md:text-sm font-medium text-zinc-500 space-y-1">{children}</div>
		</div>
	);
}

/** 1 coluna no telemóvel, 2 no tablet, 3 no computador (a receita ocupa duas). */
export function MoneyGrid({ children }: { children: React.ReactNode }) {
	return <div className="grid gap-4 md:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}
