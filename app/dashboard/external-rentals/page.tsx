"use client";

import { errorMessage } from "@/lib/utils/errors";
import { useEffect, useMemo, useState } from "react";
import { CalendarX2, Plus, Pencil, X, Ban, Flag } from "lucide-react";
import Swal from "sweetalert2";
import TopNav from "@/app/ui/dash/topNav";
import PageShell from "@/app/ui/dash/PageShell";
import DataTable from "@/app/ui/dash/DataTable";
import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { EXTERNAL_SOURCES, ExternalRental, ExternalRentalSource, Vehicle } from "@/lib/api/types";
import { cvToIso, isoToCv } from "@/lib/utils/cvTime";
import { fmtDateTime, fmtMoney } from "@/lib/utils/format";
import { can } from "@/lib/auth/staffLevel";
import { useAuth } from "@/app/auth/AuthContext";

// Alugueres feitos fora do sistema (Excel, Booking.com, balcão…): enquanto
// ativos, o carro fica bloqueado no site, no painel e na app até ao fim.

type Tab = "ACTIVE" | "ENDED" | "CANCELLED";

const TABS: { id: Tab; label: string }[] = [
	{ id: "ACTIVE", label: "A decorrer e futuros" },
	{ id: "ENDED", label: "Terminados" },
	{ id: "CANCELLED", label: "Cancelados" },
];

type Form = {
	id: number | null;
	vehicleId: number | "";
	startDate: string;
	startTime: string;
	endDate: string;
	endTime: string;
	source: ExternalRentalSource | "";
	sourceDetail: string;
	customerName: string;
	amount: string;
	reference: string;
	notes: string;
};

const emptyForm: Form = {
	id: null,
	vehicleId: "",
	startDate: "",
	startTime: "10:00",
	endDate: "",
	endTime: "10:00",
	source: "",
	sourceDetail: "",
	customerName: "",
	amount: "",
	reference: "",
	notes: "",
};

const STATE: Record<ExternalRental["state"], { label: string; className: string }> = {
	SCHEDULED: { label: "Agendado", className: "bg-amber-50 text-amber-700" },
	ONGOING: { label: "A decorrer", className: "bg-emerald-50 text-emerald-700" },
	ENDED: { label: "Terminado", className: "bg-zinc-100 text-zinc-500" },
	CANCELLED: { label: "Cancelado", className: "bg-red-50 text-red-600" },
};

const input = "w-full mt-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2";
const labelCls = "text-xs font-bold uppercase text-zinc-500";

export default function ExternalRentalsPage() {
	const user = useAuth().user;
	const canManage = can(user, "bookings.manage");
	const canSeeMoney = can(user, "finance.view");

	const [tab, setTab] = useState<Tab>("ACTIVE");
	const [vehicleFilter, setVehicleFilter] = useState<number | "">("");
	const [rows, setRows] = useState<ExternalRental[]>([]);
	const [vehicles, setVehicles] = useState<Vehicle[]>([]);
	const [loading, setLoading] = useState(true);
	const [form, setForm] = useState<Form | null>(null);
	const [saving, setSaving] = useState(false);

	async function load() {
		setLoading(true);
		try {
			const [list, cars] = await Promise.all([
				apiFetch<ExternalRental[]>(endpoints.externalRentals.list(tab, vehicleFilter || undefined)),
				vehicles.length ? Promise.resolve(vehicles) : apiFetch<Vehicle[]>(endpoints.vehicles.dashboardList),
			]);
			setRows(list);
			setVehicles(cars);
		} catch (e) {
			Swal.fire({ icon: "error", title: "Erro", text: errorMessage(e) || "Erro ao carregar os alugueres por fora.", confirmButtonColor: "#3085d6" });
		} finally {
			setLoading(false);
		}
	}

	useEffect(() => {
		load();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [tab, vehicleFilter]);

	// ?novo=1&vehicleId=… abre o formulário (atalhos de outras páginas).
	useEffect(() => {
		const q = new URLSearchParams(window.location.search);
		if (q.get("novo") === "1") {
			const v = Number(q.get("vehicleId"));
			setForm({ ...emptyForm, vehicleId: Number.isFinite(v) && v > 0 ? v : "" });
		}
	}, []);

	const activeVehicles = useMemo(
		() => vehicles.filter((v) => v.status !== "ARCHIVED").sort((a, b) => `${a.make} ${a.model}`.localeCompare(`${b.make} ${b.model}`, "pt")),
		[vehicles],
	);

	function openEdit(r: ExternalRental) {
		const s = isoToCv(r.startDate);
		const e = isoToCv(r.endDate);
		setForm({
			id: r.id,
			vehicleId: r.vehicleId,
			startDate: s.date,
			startTime: s.time,
			endDate: e.date,
			endTime: e.time,
			source: r.source,
			sourceDetail: r.sourceDetail ?? "",
			customerName: r.customerName ?? "",
			amount: r.amount != null ? String(r.amount) : "",
			reference: r.reference ?? "",
			notes: r.notes ?? "",
		});
	}

	async function handleSubmit(ev: React.FormEvent) {
		ev.preventDefault();
		if (!form) return;
		const start = cvToIso(form.startDate, form.startTime);
		const end = cvToIso(form.endDate, form.endTime);
		if (new Date(end) <= new Date(start)) {
			Swal.fire({ icon: "warning", title: "Datas", text: "O fim tem de ser depois do início.", confirmButtonColor: "#3085d6" });
			return;
		}
		setSaving(true);
		try {
			const body = {
				vehicleId: Number(form.vehicleId),
				startDate: start,
				endDate: end,
				source: form.source,
				sourceDetail: form.source === "OUTRO" ? form.sourceDetail : null,
				customerName: form.customerName || null,
				amount: form.amount !== "" ? Number(form.amount.replace(",", ".")) : null,
				reference: form.reference || null,
				notes: form.notes || null,
			};
			await apiFetch(form.id ? endpoints.externalRentals.update(form.id) : endpoints.externalRentals.create, {
				method: form.id ? "PUT" : "POST",
				body: JSON.stringify(body),
			});
			setForm(null);
			await load();
			Swal.fire({ icon: "success", title: "Guardado", text: "O carro fica bloqueado nessas datas no site, no painel e na app.", timer: 2200, showConfirmButton: false });
		} catch (e) {
			// 409: reserva do sistema (ou outro aluguer por fora) nas mesmas datas.
			const msg: string = errorMessage(e) || "Erro ao guardar.";
			const isBooking = /reserva n\.º/i.test(msg);
			const res = await Swal.fire({
				icon: "error",
				title: isBooking ? "Há uma reserva nessas datas" : "Não foi possível guardar",
				text: msg,
				showCancelButton: isBooking,
				confirmButtonText: isBooking ? "Ver reservas" : "OK",
				cancelButtonText: "Voltar",
				confirmButtonColor: "#3085d6",
			});
			if (isBooking && res.isConfirmed) window.open("/dashboard/bookings", "_blank");
		} finally {
			setSaving(false);
		}
	}

	async function act(r: ExternalRental, kind: "end" | "cancel") {
		const res = await Swal.fire({
			title: kind === "end" ? "Terminar agora?" : "Cancelar este aluguer?",
			text:
				kind === "end"
					? `O ${r.vehicleName} voltou mais cedo e fica livre a partir de agora.`
					: `O aluguer fica no histórico como cancelado e as datas do ${r.vehicleName} ficam livres.`,
			icon: "warning",
			showCancelButton: true,
			confirmButtonColor: "#d33",
			cancelButtonColor: "#3085d6",
			confirmButtonText: kind === "end" ? "Sim, terminar" : "Sim, cancelar",
			cancelButtonText: "Voltar",
		});
		if (!res.isConfirmed) return;
		try {
			await apiFetch(kind === "end" ? endpoints.externalRentals.end(r.id) : endpoints.externalRentals.cancel(r.id), { method: "POST" });
			await load();
		} catch (e) {
			Swal.fire({ icon: "error", title: "Erro", text: errorMessage(e) || "Erro.", confirmButtonColor: "#3085d6" });
		}
	}

	return (
		<div>
			<TopNav
				title="Alugueres por fora"
				subtitle="Carros alugados fora do sistema (Excel, Booking.com…) ficam bloqueados até ao fim"
				right={
					canManage && (
						<button
							onClick={() => setForm({ ...emptyForm })}
							className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-extrabold uppercase tracking-tight text-white hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 active:scale-95"
						>
							<Plus size={16} />
							<span>Bloquear carro</span>
						</button>
					)
				}
			/>
			<PageShell>
				<div className="max-w-7xl mx-auto space-y-6">
					<div className="flex flex-wrap items-center gap-3">
						<div className="flex flex-wrap gap-2">
							{TABS.map((t) => (
								<button
									key={t.id}
									onClick={() => setTab(t.id)}
									className={`rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-tight border transition-colors ${
										tab === t.id ? "bg-primary text-white border-primary" : "bg-white dark:bg-zinc-900 text-zinc-600 border-zinc-200 dark:border-zinc-700 hover:border-primary"
									}`}
								>
									{t.label}
								</button>
							))}
						</div>
						<select
							className="ml-auto rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
							value={vehicleFilter}
							onChange={(e) => setVehicleFilter(e.target.value ? Number(e.target.value) : "")}
						>
							<option value="">Todos os carros</option>
							{activeVehicles.map((v) => (
								<option key={v.id} value={v.id}>
									{v.make} {v.model} · {v.licensePlate}
								</option>
							))}
						</select>
					</div>

					{loading ? (
						<div className="flex h-[40vh] items-center justify-center gap-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl">
							<CalendarX2 className="w-8 h-8 text-primary animate-pulse" />
						</div>
					) : (
						<DataTable
							emptyText={tab === "ACTIVE" ? "Nenhum carro alugado por fora neste momento." : "Sem registos."}
							columns={[
								{
									key: "vehicle",
									label: "Carro",
									render: (r: ExternalRental) => (
										<div>
											<div className="font-bold">{r.vehicleName}</div>
											<div className="text-xs text-zinc-500">{r.licensePlate}</div>
										</div>
									),
								},
								{
									key: "period",
									label: "Período",
									render: (r: ExternalRental) => (
										<div className="text-sm whitespace-nowrap">
											<div>{fmtDateTime(r.startDate)}</div>
											<div className="text-zinc-500">até {fmtDateTime(r.endDate)}</div>
										</div>
									),
								},
								{
									key: "source",
									label: "Origem",
									render: (r: ExternalRental) => (
										<div>
											<div className="font-semibold">{r.sourceLabel}</div>
											{r.reference && <div className="text-xs text-zinc-500">Ref. {r.reference}</div>}
										</div>
									),
								},
								{ key: "customer", label: "Cliente", render: (r: ExternalRental) => r.customerName || <span className="text-zinc-400">—</span> },
								...(canSeeMoney
									? [{ key: "amount", label: "Valor", render: (r: ExternalRental) => (r.amount != null ? fmtMoney(r.amount, "CVE") : <span className="text-zinc-400">—</span>) }]
									: []),
								{
									key: "state",
									label: "Estado",
									render: (r: ExternalRental) => (
										<span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider ${STATE[r.state].className}`}>
											{STATE[r.state].label}
										</span>
									),
								},
								...(canManage
									? [
											{
												key: "actions",
												label: "Ações",
												render: (r: ExternalRental) =>
													r.state === "CANCELLED" ? null : (
														<div className="flex justify-end gap-1">
															<button onClick={() => openEdit(r)} className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-500 hover:text-primary" title="Editar">
																<Pencil size={17} />
															</button>
															{r.state === "ONGOING" && (
																<button onClick={() => act(r, "end")} className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-500 hover:text-emerald-600" title="Terminar agora (voltou mais cedo)">
																	<Flag size={17} />
																</button>
															)}
															<button onClick={() => act(r, "cancel")} className="p-2 hover:bg-red-50 rounded-lg text-zinc-500 hover:text-red-600" title="Cancelar">
																<Ban size={17} />
															</button>
														</div>
													),
											},
										]
									: []),
							]}
							rows={rows}
						/>
					)}
				</div>
			</PageShell>

			{form && (
				<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
					<div className="bg-white dark:bg-zinc-900 rounded-2xl max-w-lg w-full p-6 relative max-h-[92vh] overflow-y-auto">
						<button onClick={() => setForm(null)} className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-700">
							<X size={20} />
						</button>
						<h3 className="text-lg font-black mb-1">{form.id ? "Editar aluguer por fora" : "Bloquear carro (aluguer por fora)"}</h3>
						<p className="text-xs text-zinc-500 mb-5">O carro não pode ser reservado no site, no painel nem na app entre estas datas.</p>
						<form onSubmit={handleSubmit} className="space-y-4">
							<div>
								<label className={labelCls}>Carro</label>
								<select className={input} value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value ? Number(e.target.value) : "" })} required>
									<option value="" disabled>Escolha o carro</option>
									{activeVehicles.map((v) => (
										<option key={v.id} value={v.id}>
											{v.make} {v.model} · {v.licensePlate}
										</option>
									))}
								</select>
							</div>
							<div className="grid grid-cols-2 gap-3">
								<div>
									<label className={labelCls}>Início</label>
									<input type="date" className={input} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value, endDate: form.endDate || e.target.value })} required />
								</div>
								<div>
									<label className={labelCls}>Hora</label>
									<input type="time" className={input} value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} required />
								</div>
								<div>
									<label className={labelCls}>Fim</label>
									<input type="date" className={input} value={form.endDate} min={form.startDate || undefined} onChange={(e) => setForm({ ...form, endDate: e.target.value })} required />
								</div>
								<div>
									<label className={labelCls}>Hora</label>
									<input type="time" className={input} value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} required />
								</div>
							</div>
							<div>
								<label className={labelCls}>Origem</label>
								<select className={input} value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as ExternalRentalSource })} required>
									<option value="" disabled>Onde foi alugado?</option>
									{EXTERNAL_SOURCES.map((s) => (
										<option key={s.value} value={s.value}>{s.label}</option>
									))}
								</select>
							</div>
							{form.source === "OUTRO" && (
								<div>
									<label className={labelCls}>Plataforma / origem</label>
									<input className={input} value={form.sourceDetail} maxLength={120} onChange={(e) => setForm({ ...form, sourceDetail: e.target.value })} required placeholder="Ex.: Turo, agência parceira…" />
								</div>
							)}
							<p className="text-[11px] font-bold uppercase tracking-widest text-zinc-400 pt-2">Opcional</p>
							<div className="grid grid-cols-2 gap-3">
								<div>
									<label className={labelCls}>Cliente</label>
									<input className={input} value={form.customerName} maxLength={160} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
								</div>
								<div>
									<label className={labelCls}>Referência</label>
									<input className={input} value={form.reference} maxLength={120} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="N.º da reserva externa" />
								</div>
							</div>
							{canSeeMoney && (
								<div>
									<label className={labelCls}>Valor recebido (CVE)</label>
									<input type="number" min={0} step="0.01" className={input} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
									<p className="text-[11px] text-zinc-400 mt-1">Se preencher, entra nos totais do relatório de alugueres.</p>
								</div>
							)}
							<div>
								<label className={labelCls}>Notas</label>
								<textarea className={input} rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
							</div>
							<div className="flex justify-end gap-2 pt-2">
								<button type="button" onClick={() => setForm(null)} className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-bold">
									Voltar
								</button>
								<button type="submit" disabled={saving} className="rounded-lg bg-primary px-5 py-2 text-sm font-extrabold text-white disabled:opacity-60">
									{saving ? "A guardar…" : form.id ? "Guardar" : "Bloquear"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}
		</div>
	);
}
