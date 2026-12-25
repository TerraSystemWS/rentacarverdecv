"use client";

import { errorMessage } from "@/lib/utils/errors";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import TopNav from "@/app/ui/dash/topNav";
import PageShell from "@/app/ui/dash/PageShell";
import StatCard, { computeTrend } from "@/app/ui/dash/StatCard";
import RevenueOverview from "@/app/dashboard/_components/RevenueOverview";
import CashflowDetails from "@/app/dashboard/_components/CashflowDetails";
import FleetOccupancy from "@/app/dashboard/_components/FleetOccupancy";
import MonthCashflow from "@/app/dashboard/_components/MonthCashflow";
import MonthPicker, { monthFromUrl, monthToUrl } from "@/app/ui/dash/MonthPicker";
import { currentMonth, monthLabel } from "@/lib/utils/months";
import { StaffRequestBanner } from "@/app/dashboard/users/_components/staff-requests";
import { can } from "@/lib/auth/staffLevel";

import { endpoints } from "@/lib/api/endpoints";
import type { DashboardSummary, MonthStats } from "@/lib/api/types";

import { useAuth } from "@/app/auth/AuthContext";
import {
	Users as UsersIcon,
	Car as CarIcon,
	CalendarCheck,
	MessageCircle,
	ArrowRight,
	TrendingUp,
	Loader2,
	Gauge
} from "lucide-react";

export default function DashboardHome() {
	const router = useRouter();
	const { authFetch, isLoading, isAuthenticated, user } = useAuth();
	// Valores e ocupação da frota: só com "finance.view".
	const isAgent = !can(user, "finance.view");

	const [data, setData] = useState<DashboardSummary | null>(null);
	const [err, setErr] = useState<string | null>(null);
	// Vista por mês: cada mês começa do zero; ?mes=AAAA-MM mostra um mês anterior.
	const [month, setMonth] = useState<string>(currentMonth());
	const [stats, setStats] = useState<MonthStats | null>(null);

	useEffect(() => {
		setMonth(monthFromUrl());
	}, []);

	function changeMonth(m: string) {
		setMonth(m);
		monthToUrl(m === currentMonth() ? "" : m);
	}

	useEffect(() => {
		if (isLoading || !isAuthenticated) return;
		let cancelled = false;
		setStats(null);
		authFetch(endpoints.dashboard.monthStats(month))
			.then((r) => (r.ok ? r.json() : null))
			.then((j) => {
				if (!cancelled) setStats(j as MonthStats | null);
			})
			.catch(() => {});
		return () => {
			cancelled = true;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [month, isLoading, isAuthenticated]);

	const prevName = monthLabel(stats?.previous.month ?? currentMonth()).split(" ")[0].toLowerCase();
	const monthTrend = (cur: number, prev: number, noun: string) => {
		const detail = `${cur} ${noun} em ${monthLabel(month)} (${prev} em ${prevName})`;
		if (prev === 0) return cur === 0 ? { text: `Sem ${noun} neste mês`, direction: "flat" as const, detail } : { text: `+${cur} ${noun} no mês`, direction: "up" as const, detail };
		const pct = Math.round(((cur - prev) / prev) * 100);
		if (pct === 0) return { text: `Igual a ${prevName}`, direction: "flat" as const, detail };
		return { text: `${pct > 0 ? "+" : ""}${pct}% vs. ${prevName}`, direction: pct > 0 ? ("up" as const) : ("down" as const), detail };
	};

	useEffect(() => {
		if (isLoading) return;

		if (!isAuthenticated) {
			setData(null);
			setErr(null);
			router.replace("/dashboard/login");
			return;
		}

		let cancelled = false;

		(async () => {
			try {
				setErr(null);
				const res = await authFetch(endpoints.dashboard.summary);

				if (res.status === 401) {
					if (!cancelled) {
						setData(null);
						router.replace("/dashboard/login");
					}
					return;
				}

				if (!res.ok) {
					const text = await res.text().catch(() => "");
					throw new Error(
						text || `Erro ao carregar resumo (HTTP ${res.status}).`,
					);
				}

				const json = (await res.json()) as DashboardSummary;
				if (!cancelled) setData(json);
			} catch (e) {
				if (!cancelled) setErr(errorMessage(e) || "Erro ao carregar resumo.");
			}
		})();

		return () => {
			cancelled = true;
		};
		// authFetch vem do contexto; pô-lo aqui repetia os pedidos sem necessidade.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [isLoading, isAuthenticated, router]);

	return (
		<main className="min-h-screen pb-20">
			<TopNav
				title="Bem-vindo de volta"
				subtitle={month === currentMonth() ? "O que está a acontecer com a Rent a Car Verde este mês." : `Resumo de ${monthLabel(month)}.`}
			/>

			<PageShell>
				<div className="max-w-7xl mx-auto space-y-10">
					{/* Pedido de outro Superadmin para desativar/rebaixar esta conta: aceitar ou contestar. */}
					<StaffRequestBanner enabled={can(user, "dashboard.access")} />
					<div className="flex flex-wrap items-center justify-between gap-3">
						<p className="text-sm font-medium text-zinc-500 m-0">
							Cada mês começa do zero. Os meses anteriores ficam sempre disponíveis aqui.
						</p>
						<MonthPicker value={month} onChange={changeMonth} />
					</div>
					{isLoading || !data ? (
						<div className="flex flex-col items-center justify-center min-h-[400px] gap-4 bg-white/50 rounded-3xl border border-dashed border-border/60">
							<div className="relative">
								<div className="w-12 h-12 rounded-2xl bg-primary/20 animate-pulse"></div>
								<Loader2 className="w-6 h-6 text-primary animate-spin absolute inset-0 m-auto" />
							</div>
							<p className="text-sm font-medium text-muted-foreground animate-pulse">
								{isLoading ? "A validar sessão..." : "A carregar dados do dashboard..."}
							</p>
						</div>
					) : err ? (
						<div className="bg-destructive/5 border border-destructive/20 rounded-2xl p-6 text-center">
							<p className="text-sm font-semibold text-destructive">{err}</p>
							<button
								onClick={() => window.location.reload()}
								className="mt-4 btn-outline border-destructive/20 text-destructive"
							>
								Tentar novamente
							</button>
						</div>
					) : (
						<section className="animate-in fade-in slide-in-from-bottom-8 duration-1000 ease-out">
							<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
								<StatCard
									label="Utilizadores"
									value={data.users}
									icon={UsersIcon}
									trend={stats ? monthTrend(stats.current.newUsers, stats.previous.newUsers, "registos") : computeTrend(data.newUsers30d ?? 0, data.newUsersPrev30d ?? 0, "registos")}
								/>
								<StatCard
									label="Veículos"
									value={data.vehicles}
									icon={CarIcon}
								/>
								<StatCard
									label="Reservas Ativas"
									value={data.activeBookings}
									icon={CalendarCheck}
									trend={stats ? monthTrend(stats.current.newBookings, stats.previous.newBookings, "reservas novas") : computeTrend(data.newBookings30d ?? 0, data.newBookingsPrev30d ?? 0, "reservas novas")}
								/>
								<StatCard
									label="Mensagens"
									value={data.unreadRecipients}
									icon={MessageCircle}
									hint="Não lidas"
								/>
							</div>

							{/* Cashflow Statistics Section */}
							{!isAgent && (<>
							<div className="mt-10">
								<h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50 mb-6 tracking-tight flex items-center gap-2">
									<TrendingUp className="w-5 h-5 text-primary" />
									Fluxo de Caixa · {monthLabel(month)}
								</h3>
								{stats ? (
									<MonthCashflow stats={stats} />
								) : (
									<CashflowDetails
										dailyIncome={data.dailyIncome}
										weeklyIncome={data.weeklyIncome}
										monthlyIncome={data.monthlyIncome}
										pendingIncome={data.pendingIncome}
										cancelledIncome={data.cancelledIncome ?? 0}
										cancelledCount={data.cancelledCount ?? 0}
										cancelledPaidIncome={data.cancelledPaidIncome ?? 0}
										cancelledPaidCount={data.cancelledPaidCount ?? 0}
									/>
								)}
							</div>

							{/* Revenue Overview Section - Full Width */}
							<div className="mt-12">
								{stats ? (
									<RevenueOverview
										monthlyRevenue={{}}
										revenueByStatus={stats.current.revenueByStatus}
										totalIncome={stats.current.revenue ?? 0}
										dailyRevenue={stats.current.dailyRevenue}
										totalLabel={`Receita de ${monthLabel(month)}`}
										subtitle="Receita paga em cada dia do mês (os alugueres que passam de um mês para o outro contam a parte dos dias)."
									/>
								) : (
									<RevenueOverview
										monthlyRevenue={data.monthlyRevenue}
										revenueByStatus={data.revenueByStatus}
										totalIncome={data.totalIncome}
									/>
								)}
							</div>

							{/* Ocupação da frota */}
							<div className="mt-12">
								<h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50 mb-6 tracking-tight flex items-center gap-2">
									<Gauge className="w-5 h-5 text-primary" />
									Ocupação da Frota · {monthLabel(month)}
								</h3>
								<FleetOccupancy month={month} />
							</div>
							</>)}

							<div className="mt-12 grid gap-8 lg:grid-cols-2">
								<div className="card-solid p-8 group cursor-pointer overflow-hidden relative border-zinc-200 dark:border-zinc-800 shadow-sm transition-all duration-300 hover:shadow-md">
									<div className="relative z-10">
										<h3 className="text-2xl font-extrabold mb-3 tracking-tight text-zinc-900 dark:text-zinc-50">Atalhos Rápidos</h3>
										<p className="text-sm font-medium text-zinc-500 mb-8 max-w-sm">Gira a sua frota e reservas com ferramentas de alta performance.</p>
										<div className="flex flex-wrap gap-4">
											{can(user, "bookings.manage") && (
												<Link href="/dashboard/bookings?novo=1" className="btn-primary h-12 inline-flex items-center">
													Nova Reserva
												</Link>
											)}
											{can(user, "vehicles.manage") && (
												<Link href="/dashboard/vehicles?novo=1" className="btn-secondary h-12 inline-flex items-center">
													Adicionar Veículo
												</Link>
											)}
										</div>
									</div>
								</div>

								<div className="bg-zinc-900 p-8 text-white group cursor-pointer overflow-hidden relative shadow-sm transition-all duration-300 hover:shadow-lg border border-zinc-800 rounded-lg">
									<div className="absolute -bottom-10 -right-10 w-64 h-64 bg-primary/10 rounded-full blur-[80px] group-hover:bg-primary/20 transition-all duration-700"></div>

									<div className="relative z-10 flex flex-col h-full justify-between">
										<div>
											<h3 className="text-2xl font-extrabold mb-3 tracking-tight">Estado do Sistema</h3>
											<p className="text-sm font-medium text-zinc-400 mb-8">Todos os sistemas estão operacionais e seguros.</p>
										</div>

										<div className="flex items-center justify-between">
											<div className="flex items-center gap-3 text-primary font-bold text-xs uppercase tracking-wider group-hover:translate-x-2 transition-transform duration-300">
												<span>Consultar Logs Detalhados</span>
												<ArrowRight className="w-5 h-5" />
											</div>
											<div className="flex gap-1.5">
												{[1, 2, 3, 4].map(i => (
													<div key={i} className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" style={{ animationDelay: `${i * 150}ms` }} />
												))}
											</div>
										</div>
									</div>
								</div>
							</div>
						</section>
					)}
				</div>
			</PageShell>
		</main>
	);
}
