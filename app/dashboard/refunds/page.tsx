"use client";

import { errorMessage } from "@/lib/utils/errors";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Swal from "sweetalert2";
import { CheckCircle2, Copy, Loader2, Undo2 } from "lucide-react";
import TopNav from "@/app/ui/dash/topNav";
import PageShell from "@/app/ui/dash/PageShell";
import DataTable from "@/app/ui/dash/DataTable";
import { apiFetch } from "@/lib/api/client";
import { authFetch } from "@/app/auth/api";
import { endpoints } from "@/lib/api/endpoints";
import type { Refund } from "@/lib/api/types";
import { useAuth } from "@/app/auth/AuthContext";
import { can } from "@/lib/auth/staffLevel";
import { fmtDateTime, fmtMoney } from "@/lib/utils/format";

const escapeHtml = (v?: string | null) =>
	(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** "2026-12-15T10:30" (hora local do browser) para o <input type="datetime-local">. */
function localInputValue(d = new Date()) {
	const p = (n: number) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

type Tab = "PENDING" | "DONE" | "NONE";
const TABS: { key: Tab; label: string }[] = [
	{ key: "PENDING", label: "Por fazer" },
	{ key: "DONE", label: "Feitos" },
	{ key: "NONE", label: "Sem reembolso" },
];

/**
 * Reservas pagas canceladas pela equipa (Reservas → "Cancelar e reembolsar").
 * O estorno faz-se à mão no Portal do Comerciante da SISP (ou devolvendo o
 * dinheiro, se foi pago à mão); aqui marca-se como feito, o que emite a nota
 * de crédito e a envia ao cliente.
 */
export default function RefundsPage() {
	const { user } = useAuth();
	const canComplete = can(user, "bookings.manage");
	const [tab, setTab] = useState<Tab>("PENDING");
	const [rows, setRows] = useState<Refund[]>([]);
	const [loading, setLoading] = useState(true);
	const [err, setErr] = useState<string | null>(null);

	async function load(t: Tab = tab) {
		setLoading(true);
		setErr(null);
		try {
			setRows(await apiFetch<Refund[]>(endpoints.refunds.list(t)));
		} catch (e) {
			setErr(errorMessage(e) || "Erro ao carregar os reembolsos.");
		} finally {
			setLoading(false);
		}
	}

	useEffect(() => {
		load(tab);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [tab]);

	async function copy(text: string) {
		try {
			await navigator.clipboard.writeText(text);
			Swal.fire({ toast: true, position: "top-end", icon: "success", title: "Copiado", showConfirmButton: false, timer: 1200 });
		} catch {
			/* sem acesso à área de transferência: o texto continua selecionável */
		}
	}

	async function openPdf(invoiceId: number) {
		try {
			const res = await authFetch(endpoints.invoices.pdf(invoiceId));
			if (!res.ok) throw new Error("Não foi possível abrir o documento.");
			window.open(URL.createObjectURL(await res.blob()), "_blank");
		} catch (e) {
			Swal.fire({ icon: "error", title: "Erro", text: errorMessage(e) || "Erro ao abrir o documento.", confirmButtonColor: "#3085d6" });
		}
	}

	async function handleComplete(r: Refund) {
		const result = await Swal.fire({
			title: `Estorno da reserva #${r.booking_id} feito?`,
			html:
				`<div style="text-align:left;font-size:14px">` +
				`<p>${escapeHtml(r.customer_name)} — <b>${fmtMoney(Number(r.amount), "CVE")}</b></p>` +
				`<p style="margin-top:6px;font-size:12px;color:#52525b">${r.paid_online
					? `Confirme que o estorno foi aceite no Portal do Comerciante da SISP (referência do pagamento <code>${escapeHtml(r.merchant_ref)}</code>).`
					: "Confirme que o dinheiro foi devolvido ao cliente."}</p>` +
				`<label style="display:block;margin-top:14px;font-weight:600">Referência do estorno</label>` +
				`<input id="refund-ref" maxlength="120" class="swal2-input" style="margin:6px 0 0;width:100%" placeholder="${r.paid_online ? "N.º do estorno no Portal SISP" : "ex.: transferência BCA 15/12"}">` +
				`<label style="display:block;margin-top:14px;font-weight:600">Data do estorno</label>` +
				`<input id="refund-date" type="datetime-local" value="${localInputValue()}" max="${localInputValue()}" class="swal2-input" style="margin:6px 0 0;width:100%">` +
				`<p style="margin-top:10px;font-size:12px;color:#71717a">É emitida a nota de crédito, que segue por email para o cliente. Não se pode desfazer.</p>` +
				`</div>`,
			icon: "question",
			showCancelButton: true,
			confirmButtonColor: "#059669",
			cancelButtonColor: "#71717a",
			confirmButtonText: "Sim, foi estornado",
			cancelButtonText: "Voltar",
			showLoaderOnConfirm: true,
			allowOutsideClick: () => !Swal.isLoading(),
			preConfirm: async () => {
				const reference = (document.getElementById("refund-ref") as HTMLInputElement).value.trim();
				const date = (document.getElementById("refund-date") as HTMLInputElement).value;
				if (!reference) {
					Swal.showValidationMessage("Indique a referência do estorno.");
					return false;
				}
				try {
					return await apiFetch<Refund>(endpoints.refunds.complete(r.id), {
						method: "POST",
						body: JSON.stringify({ reference, refundedAt: date ? new Date(date).toISOString() : null }),
					});
				} catch (e) {
					Swal.showValidationMessage(errorMessage(e) || "Não foi possível registar o estorno.");
					return false;
				}
			},
		});
		if (!result.isConfirmed) return;
		const done = result.value as Refund;
		setRows((prev) => prev.filter((x) => x.id !== r.id));
		Swal.fire({
			icon: "success",
			title: "Reembolso registado",
			text: done.credit_note_number ? `Nota de crédito ${done.credit_note_number} emitida e enviada ao cliente.` : "Registado.",
			confirmButtonColor: "#3baa4e",
		});
	}

	const viewRows = useMemo(
		() =>
			rows.map((r) => ({
				...r,
				booking: (
					<div className="flex flex-col">
						<span className="font-bold">#{r.booking_id}</span>
						<span className="text-xs text-zinc-500">{r.vehicle_title}</span>
						<span className="text-[11px] text-zinc-400">Levantamento {fmtDateTime(r.start_at)}</span>
					</div>
				),
				customer: (
					<div className="flex flex-col">
						<span>{r.customer_name}</span>
						<span className="text-xs text-zinc-400">{r.customer_email ?? "—"}</span>
					</div>
				),
				money: (
					<div className="flex flex-col">
						<span className="font-bold text-gray-900">{fmtMoney(Number(r.amount), "CVE")}</span>
						<span className="text-[11px] text-zinc-400">
							de {fmtMoney(Number(r.paid_amount), "CVE")} pagos
							{Number(r.amount) !== Number(r.suggested_amount) ? ` · política: ${fmtMoney(Number(r.suggested_amount), "CVE")}` : ""}
						</span>
					</div>
				),
				cancelled: (
					<div className="flex flex-col">
						<span>{fmtDateTime(r.created_at)}</span>
						<span className="text-[11px] text-zinc-400">
							{r.hours_before_pickup == null ? "" : r.hours_before_pickup < 0 ? "depois do levantamento previsto" : `${r.hours_before_pickup} h antes`}
							{r.requested_by ? ` · ${r.requested_by}` : ""}
						</span>
						{r.reason && <span className="text-[11px] text-zinc-500 italic max-w-56 whitespace-normal" title="Interno: o cliente não vê">“{r.reason}”</span>}
					</div>
				),
				payment: r.paid_online ? (
					<div className="flex flex-col gap-1 text-[11px]">
						<span className="text-zinc-500">Online (vinti4)</span>
						{r.merchant_ref && (
							<button onClick={() => copy(r.merchant_ref!)} className="flex items-center gap-1 font-mono text-zinc-700 hover:text-primary" title="Referência do pagamento — copiar">
								<Copy size={11} /> {r.merchant_ref}
							</button>
						)}
						{r.sisp_transaction && (
							<button onClick={() => copy(r.sisp_transaction!)} className="flex items-center gap-1 font-mono text-zinc-700 hover:text-primary" title="Transação (CP/TID) na rede vinti4 — copiar">
								<Copy size={11} /> CP/TID {r.sisp_transaction}
							</button>
						)}
					</div>
				) : (
					<span className="text-[11px] text-zinc-500">À mão (dinheiro/transferência)</span>
				),
				docs: (
					<div className="flex flex-col gap-1 text-xs">
						{r.receipt_id && (
							<button onClick={() => openPdf(r.receipt_id!)} className="text-left text-primary hover:underline">Recibo {r.receipt_number}</button>
						)}
						{r.credit_note_id && (
							<button onClick={() => openPdf(r.credit_note_id!)} className="text-left font-bold text-primary hover:underline">NC {r.credit_note_number}</button>
						)}
					</div>
				),
				done: r.status === "DONE" ? (
					<div className="flex flex-col text-[11px]">
						<span className="font-bold text-emerald-700">{r.refunded_at ? fmtDateTime(r.refunded_at) : "—"}</span>
						<span className="font-mono text-zinc-600">{r.external_reference}</span>
						{r.completed_by && <span className="text-zinc-400">{r.completed_by}</span>}
					</div>
				) : null,
				actions:
					r.status === "PENDING" && canComplete ? (
						<div className="flex justify-end">
							<button
								onClick={() => handleComplete(r)}
								className="flex items-center gap-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider transition-colors"
							>
								<CheckCircle2 size={13} />
								Marcar como estornado
							</button>
						</div>
					) : null,
			})),
		[rows, canComplete],
	);

	const total = rows.reduce((t, r) => t + Number(r.amount || 0), 0);

	return (
		<div>
			<TopNav title="Reembolsos" subtitle="Reservas pagas canceladas: estorno no Portal do Comerciante da SISP e nota de crédito" />
			<PageShell>
				<div className="max-w-7xl mx-auto space-y-6">
					<div className="flex flex-wrap items-center gap-2">
						{TABS.map((t) => (
							<button
								key={t.key}
								onClick={() => setTab(t.key)}
								className={`px-4 py-2 rounded-lg text-xs font-extrabold uppercase tracking-tight transition-colors ${tab === t.key ? "bg-primary text-white shadow-lg shadow-primary/20" : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"}`}
							>
								{t.label}
							</button>
						))}
						{!loading && tab !== "NONE" && rows.length > 0 && (
							<p className="text-sm text-zinc-500 sm:ml-auto">
								<strong className="text-zinc-800">{rows.length}</strong> reembolso{rows.length === 1 ? "" : "s"} ·{" "}
								<strong className="text-zinc-800">{fmtMoney(total, "CVE")}</strong>
								{tab === "PENDING" ? " por devolver" : " devolvidos"}
							</p>
						)}
					</div>

					{tab === "PENDING" && (
						<div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
							<p className="font-bold">Como fazer o estorno</p>
							<ol className="mt-1 list-decimal pl-5 space-y-0.5">
								<li>Entre no Portal do Comerciante da SISP e procure o pagamento pela referência (ou pelo CP/TID).</li>
								<li>Faça o <b>estorno</b> (valor total) ou a <b>devolução parcial</b> do valor indicado aqui.</li>
								<li>Volte aqui e carregue em “Marcar como estornado” com a referência do estorno. O cliente recebe a nota de crédito por email.</li>
							</ol>
							<p className="mt-1 text-xs text-amber-800">A política promete o reembolso em até 5 dias úteis. Pagamentos feitos à mão devolvem-se pelo mesmo meio.</p>
						</div>
					)}

					{loading && (
						<div className="flex flex-col h-[40vh] items-center justify-center gap-6 bg-white border border-zinc-200">
							<Loader2 className="w-10 h-10 text-primary animate-spin" />
						</div>
					)}

					{err && !loading && (
						<div className="flex flex-col items-center justify-center gap-4 bg-white border border-zinc-200 py-16">
							<p className="text-sm text-zinc-600">{err}</p>
							<button onClick={() => load()} className="btn-primary px-10">Tentar novamente</button>
						</div>
					)}

					{!loading && !err && rows.length === 0 && (
						<div className="flex flex-col items-center justify-center gap-3 bg-white border border-zinc-200 py-16 text-zinc-400">
							<Undo2 className="w-8 h-8" />
							<p className="text-sm">
								{tab === "PENDING" ? "Nenhum reembolso por fazer." : tab === "DONE" ? "Ainda não há reembolsos feitos." : "Nenhuma reserva paga cancelada sem reembolso."}
							</p>
							<p className="text-xs">
								Para cancelar uma reserva paga use o botão <Undo2 size={12} className="inline" /> em{" "}
								<Link href="/dashboard/bookings" className="text-primary hover:underline">Reservas</Link>.
							</p>
						</div>
					)}

					{!loading && !err && rows.length > 0 && (
						<DataTable
							columns={[
								{ key: "booking", label: "Reserva" },
								{ key: "customer", label: "Cliente" },
								{ key: "money", label: tab === "NONE" ? "Valor" : "A devolver" },
								{ key: "cancelled", label: "Cancelada em" },
								{ key: "payment", label: "Pagamento" },
								...(tab === "DONE" ? [{ key: "done", label: "Estornado em" }] : []),
								{ key: "docs", label: "Documentos" },
								...(tab === "PENDING" ? [{ key: "actions", label: "Ações" }] : []),
							]}
							rows={viewRows}
						/>
					)}
				</div>
			</PageShell>
		</div>
	);
}
