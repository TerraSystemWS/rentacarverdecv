"use client";

import { useEffect, useMemo, useState } from "react";
import { BarChart3, FileSpreadsheet, Printer } from "lucide-react";
import Swal from "sweetalert2";
import TopNav from "@/app/ui/dash/topNav";
import PageShell from "@/app/ui/dash/PageShell";
import DataTable from "@/app/ui/dash/DataTable";
import { apiFetch } from "@/lib/api/client";
import { authFetch } from "@/app/auth/api";
import { endpoints } from "@/lib/api/endpoints";
import { RentalReport, RentalReportRow, RentalReportVehicle, Vehicle } from "@/lib/api/types";
import { CV_TIME_ZONE } from "@/lib/utils/cvTime";
import { fmtDateTime, fmtMoney } from "@/lib/utils/format";

// Relatório de alugueres: reservas do sistema (Aprovada, Paga, Pegou, Devolveu)
// e alugueres feitos por fora, num período. Os totais usam a parte de cada
// aluguer que cai no período (um aluguer de 30/11 a 02/12 conta 1 dia em novembro).

type Source = "ALL" | "SYSTEM" | "EXTERNAL";

function cvToday(): string {
	return new Intl.DateTimeFormat("en-CA", { timeZone: CV_TIME_ZONE }).format(new Date());
}

function monthRange(offset = 0): { from: string; to: string } {
	const [y, m] = cvToday().split("-").map(Number);
	const first = new Date(Date.UTC(y, m - 1 + offset, 1));
	const last = new Date(Date.UTC(y, m + offset, 0));
	const iso = (d: Date) => d.toISOString().slice(0, 10);
	return { from: iso(first), to: iso(last) };
}

const money = (v: number | null | undefined) => (v == null ? "—" : fmtMoney(v, "CVE"));
const days = (d: number) => d.toLocaleString("pt-PT", { maximumFractionDigits: 1 });

export default function RentalReportPage() {
	const [{ from, to }, setRange] = useState(monthRange());
	const [vehicleId, setVehicleId] = useState<number | "">("");
	const [source, setSource] = useState<Source>("ALL");
	const [vehicles, setVehicles] = useState<Vehicle[]>([]);
	const [report, setReport] = useState<RentalReport | null>(null);
	const [loading, setLoading] = useState(true);
	const [downloading, setDownloading] = useState<"" | "csv" | "pdf">("");

	const query = useMemo(() => {
		const q = new URLSearchParams({ from, to, source });
		if (vehicleId) q.set("vehicleId", String(vehicleId));
		return q.toString();
	}, [from, to, source, vehicleId]);

	useEffect(() => {
		apiFetch<Vehicle[]>(endpoints.vehicles.dashboardList).then(setVehicles).catch(() => {});
	}, []);

	useEffect(() => {
		if (!from || !to) return;
		let cancelled = false;
		setLoading(true);
		apiFetch<RentalReport>(endpoints.reports.rentals(query))
			.then((r) => {
				if (!cancelled) setReport(r);
			})
			.catch((e) => {
				if (!cancelled) Swal.fire({ icon: "error", title: "Erro", text: e?.message || "Erro ao carregar o relatório.", confirmButtonColor: "#3085d6" });
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});
		return () => {
			cancelled = true;
		};
	}, [query, from, to]);

	async function download(kind: "csv" | "pdf") {
		setDownloading(kind);
		try {
			const res = await authFetch(kind === "csv" ? endpoints.reports.rentalsCsv(query) : endpoints.reports.rentalsPdf(query));
			if (!res.ok) throw new Error("Não foi possível gerar o ficheiro.");
			const url = URL.createObjectURL(await res.blob());
			if (kind === "pdf") {
				window.open(url, "_blank"); // a partir daqui imprime-se ou guarda-se
			} else {
				const a = document.createElement("a");
				a.href = url;
				a.download = `relatorio-alugueres_${from}_${to}.csv`;
				document.body.appendChild(a);
				a.click();
				a.remove();
				setTimeout(() => URL.revokeObjectURL(url), 5000);
			}
		} catch (e: any) {
			Swal.fire({ icon: "error", title: "Erro", text: e?.message || "Erro ao gerar o ficheiro.", confirmButtonColor: "#3085d6" });
		} finally {
			setDownloading("");
		}
	}

	const t = report?.totals;
	const presets: { label: string; range: () => { from: string; to: string } }[] = [
		{ label: "Este mês", range: () => monthRange(0) },
		{ label: "Mês passado", range: () => monthRange(-1) },
		{ label: "Este ano", range: () => ({ from: `${cvToday().slice(0, 4)}-01-01`, to: `${cvToday().slice(0, 4)}-12-31` }) },
	];
	const field = "rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm";

	return (
		<div>
			<TopNav
				title="Relatório de alugueres"
				subtitle="Reservas do sistema e alugueres feitos por fora"
				right={
					<div className="flex gap-2">
						<button
							onClick={() => download("csv")}
							disabled={!!downloading}
							className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-xs font-extrabold uppercase tracking-tight text-zinc-700 hover:border-primary disabled:opacity-60"
						>
							<FileSpreadsheet size={16} />
							<span>{downloading === "csv" ? "A gerar…" : "Excel (CSV)"}</span>
						</button>
						<button
							onClick={() => download("pdf")}
							disabled={!!downloading}
							className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-xs font-extrabold uppercase tracking-tight text-white hover:bg-primary/90 disabled:opacity-60"
						>
							<Printer size={16} />
							<span>{downloading === "pdf" ? "A gerar…" : "PDF / Imprimir"}</span>
						</button>
					</div>
				}
			/>
			<PageShell>
				<div className="max-w-7xl mx-auto space-y-6">
					<div className="flex flex-wrap items-end gap-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4">
						<label className="text-xs font-bold uppercase text-zinc-500">
							De
							<input type="date" className={`${field} block mt-1`} value={from} max={to} onChange={(e) => setRange({ from: e.target.value, to })} />
						</label>
						<label className="text-xs font-bold uppercase text-zinc-500">
							Até
							<input type="date" className={`${field} block mt-1`} value={to} min={from} onChange={(e) => setRange({ from, to: e.target.value })} />
						</label>
						<label className="text-xs font-bold uppercase text-zinc-500">
							Carro
							<select className={`${field} block mt-1`} value={vehicleId} onChange={(e) => setVehicleId(e.target.value ? Number(e.target.value) : "")}>
								<option value="">Todos</option>
								{vehicles.map((v) => (
									<option key={v.id} value={v.id}>
										{v.make} {v.model} · {v.licensePlate}
									</option>
								))}
							</select>
						</label>
						<label className="text-xs font-bold uppercase text-zinc-500">
							Origem
							<select className={`${field} block mt-1`} value={source} onChange={(e) => setSource(e.target.value as Source)}>
								<option value="ALL">Sistema e por fora</option>
								<option value="SYSTEM">Só do sistema</option>
								<option value="EXTERNAL">Só por fora</option>
							</select>
						</label>
						<div className="flex gap-2 ml-auto">
							{presets.map((p) => (
								<button key={p.label} onClick={() => setRange(p.range())} className="rounded-lg border border-zinc-200 px-3 py-2 text-xs font-bold text-zinc-600 hover:border-primary">
									{p.label}
								</button>
							))}
						</div>
					</div>

					{loading || !report || !t ? (
						<div className="flex h-[40vh] items-center justify-center bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl">
							<BarChart3 className="w-8 h-8 text-primary animate-pulse" />
						</div>
					) : (
						<>
							<div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
								<Stat label="Alugueres" value={String(t.rentals)} detail={`${t.systemRentals} do sistema · ${t.externalRentals} por fora`} />
								<Stat label="Dias alugados" value={days(t.days)} detail={`${days(t.systemDays)} sistema · ${days(t.externalDays)} por fora`} />
								<Stat label="Ocupação média" value={`${days(t.occupancyPercent)}%`} detail={`${report.perVehicle.length} carro${report.perVehicle.length === 1 ? "" : "s"} · ${days(report.periodDays)} dias`} />
								<Stat label="Valor no período" value={money(t.totalValue)} detail={`${money(t.systemValue)} sistema · ${money(t.externalValue)} por fora`} />
							</div>

							<section className="space-y-3">
								<h2 className="text-sm font-black uppercase tracking-widest text-zinc-500">Resumo por carro</h2>
								<DataTable
									columns={[
										{ key: "vehicle", label: "Carro", render: (s: RentalReportVehicle) => (<div><div className="font-bold">{s.vehicle}</div><div className="text-xs text-zinc-500">{s.licensePlate}</div></div>) },
										{ key: "rentals", label: "Alugueres", render: (s: RentalReportVehicle) => `${s.systemRentals} + ${s.externalRentals} por fora` },
										{ key: "days", label: "Dias", render: (s: RentalReportVehicle) => `${days(s.systemDays)} + ${days(s.externalDays)} por fora` },
										{
											key: "occ",
											label: "Ocupação",
											render: (s: RentalReportVehicle) => (
												<div className="flex items-center gap-2 min-w-[120px]">
													<div className="h-2 flex-1 rounded-full bg-zinc-100 overflow-hidden">
														<div className="h-full bg-primary" style={{ width: `${Math.min(100, s.occupancyPercent)}%` }} />
													</div>
													<span className="text-xs font-bold w-12 text-right">{days(s.occupancyPercent)}%</span>
												</div>
											),
										},
										{ key: "value", label: "Valor", render: (s: RentalReportVehicle) => (<div><div className="font-bold">{money(s.totalValue)}</div>{s.externalValue > 0 && <div className="text-xs text-zinc-500">{money(s.externalValue)} por fora</div>}</div>) },
									]}
									rows={report.perVehicle as any}
								/>
							</section>

							<section className="space-y-3">
								<h2 className="text-sm font-black uppercase tracking-widest text-zinc-500">Alugueres ({report.rows.length})</h2>
								<DataTable
									emptyText="Nenhum aluguer neste período."
									columns={[
										{
											key: "type",
											label: "Origem",
											render: (r: RentalReportRow) => (
												<div>
													<span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${r.type === "SYSTEM" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
														{r.type === "SYSTEM" ? "Sistema" : "Por fora"}
													</span>
													<div className="text-xs text-zinc-500 mt-1">{r.type === "SYSTEM" ? r.reference : `${r.source}${r.reference && !r.reference.startsWith("F-") ? ` · ${r.reference}` : ""}`}</div>
												</div>
											),
										},
										{ key: "vehicle", label: "Carro", render: (r: RentalReportRow) => (<div><div className="font-semibold">{r.vehicle}</div><div className="text-xs text-zinc-500">{r.licensePlate}</div></div>) },
										{ key: "period", label: "Período", render: (r: RentalReportRow) => (<div className="text-sm whitespace-nowrap"><div>{fmtDateTime(r.start)}</div><div className="text-zinc-500">até {fmtDateTime(r.end)}</div></div>) },
										{ key: "days", label: "Dias", render: (r: RentalReportRow) => (r.days === r.daysInPeriod ? days(r.days) : `${days(r.daysInPeriod)} de ${days(r.days)}`) },
										{ key: "customer", label: "Cliente", render: (r: RentalReportRow) => (<div>{r.customer || <span className="text-zinc-400">—</span>}{r.note && <div className="text-xs text-zinc-500">{r.note}</div>}</div>) },
										{ key: "value", label: "Valor", render: (r: RentalReportRow) => (<div><div>{money(r.valueInPeriod)}</div>{r.value != null && r.value !== r.valueInPeriod && <div className="text-xs text-zinc-500">de {money(r.value)}</div>}</div>) },
										{ key: "status", label: "Estado", render: (r: RentalReportRow) => <span className="text-xs font-bold text-zinc-600">{r.status}</span> },
									]}
									rows={report.rows as any}
								/>
							</section>
						</>
					)}
				</div>
			</PageShell>
		</div>
	);
}

function Stat({ label, value, detail }: { label: string; value: string; detail: string }) {
	return (
		<div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5">
			<p className="text-[11px] font-black uppercase tracking-widest text-zinc-400">{label}</p>
			<p className="text-2xl font-black mt-2">{value}</p>
			<p className="text-xs text-zinc-500 mt-1">{detail}</p>
		</div>
	);
}
