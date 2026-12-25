"use client";

import { Coins, Clock, XCircle, TimerOff, CalendarRange, TrendingUp, TrendingDown, Minus } from "lucide-react";
import type { MonthStats } from "@/lib/api/types";
import { monthLabel } from "@/lib/utils/months";
import MoneyCard, { MoneyGrid, cve } from "./MoneyCard";

// Fluxo de caixa do mês escolhido: cada mês começa do zero. Um aluguer que
// passa de um mês para o outro conta em cada um a parte dos dias (e do valor).

const num = (v: number) => v.toLocaleString("pt-PT", { maximumFractionDigits: 1 });

function Delta({ cur, prev, prevName }: { cur: number; prev: number; prevName: string }) {
	if (!prev) return <span className="text-[11px] font-bold text-zinc-400">{prevName}: —</span>;
	const pct = Math.round(((cur - prev) / prev) * 100);
	const Icon = pct > 0 ? TrendingUp : pct < 0 ? TrendingDown : Minus;
	const cls = pct > 0 ? "text-green-600 bg-green-50" : pct < 0 ? "text-red-600 bg-red-50" : "text-zinc-500 bg-zinc-100";
	return (
		<span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${cls}`} title={`${prevName}: ${cve(prev)}`}>
			<Icon className="w-3 h-3" />
			{pct > 0 ? "+" : ""}
			{pct}% vs. {prevName}
		</span>
	);
}

export default function MonthCashflow({ stats }: { stats: MonthStats }) {
	const c = stats.current;
	const p = stats.previous;
	const prevName = monthLabel(p.month).split(" ")[0].toLowerCase();
	return (
		<MoneyGrid>
			<MoneyCard featured icon={Coins} dot="bg-green-500" label={`Receita de ${monthLabel(c.month)}`} money={c.revenue}>
				<p>
					{cve(c.revenueSystem)} do sistema · {cve(c.revenueExternal)} por fora
				</p>
				<Delta cur={c.revenue ?? 0} prev={p.revenue ?? 0} prevName={prevName} />
			</MoneyCard>
			<MoneyCard icon={CalendarRange} dot="bg-blue-500" label="Alugueres no mês" value={String(c.rentals)}>
				<p>
					{c.systemRentals} do sistema · {c.externalRentals} por fora
				</p>
				<p>
					{num(c.rentedDays)} dias alugados · ocupação {num(c.occupancyPercent)}%
				</p>
			</MoneyCard>
			<MoneyCard icon={Clock} dot="bg-amber-500" label="Por pagar" money={c.pending}>
				<p>
					{c.pendingCount} reserva{c.pendingCount === 1 ? "" : "s"} com dias neste mês
				</p>
			</MoneyCard>
			<MoneyCard icon={XCircle} dot="bg-red-500" label="Canceladas" money={c.cancelledPaid}>
				<p>
					{c.cancelledPaidCount ?? 0} reserva{c.cancelledPaidCount === 1 ? " paga e depois cancelada" : "s pagas e depois canceladas"}
				</p>
				{(c.refundCount ?? 0) > 0 && (
					<p title="Reservas pagas canceladas pela equipa: o valor devolvido já não conta na receita">
						Reembolsos: {cve(c.refunded ?? null)} ({c.refundCount} reserva{c.refundCount === 1 ? "" : "s"})
					</p>
				)}
			</MoneyCard>
			<MoneyCard icon={TimerOff} dot="bg-gray-400" label="Expiradas" money={c.cancelled}>
				<p>
					{c.cancelledCount} reserva{c.cancelledCount === 1 ? " que nunca foi paga" : "s que nunca foram pagas"}
				</p>
			</MoneyCard>
		</MoneyGrid>
	);
}
