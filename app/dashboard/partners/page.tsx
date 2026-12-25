"use client";

import { errorMessage } from "@/lib/utils/errors";
import { useEffect, useState } from "react";
import { Handshake, Plus, Pencil, Trash2, Globe, Archive, ArchiveRestore } from "lucide-react";
import Swal from "sweetalert2";
import TopNav from "@/app/ui/dash/topNav";
import PageShell from "@/app/ui/dash/PageShell";
import DataTable from "@/app/ui/dash/DataTable";
import PartnerDialog from "./_components/partner-dialog";
import PartnerForm from "./_components/partner-form";
import { useAuth } from "@/app/auth/AuthContext";
import { endpoints, API_BASE_URL } from "@/lib/api/endpoints";
import { Partner } from "@/lib/api/types";

export default function PartnersPage() {
    const { authFetch } = useAuth();
    const [partners, setPartners] = useState<Partner[]>([]);
    const [loading, setLoading] = useState(true);
    const [err, setErr] = useState<string | null>(null);

    // Dialog State
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [editingPartner, setEditingPartner] = useState<Partner | null>(null);

    async function fetchPartners() {
        setLoading(true);
        setErr(null);
        try {
            const res = await authFetch(endpoints.partners.dashboard);
            if (!res.ok) throw new Error("Erro ao carregar parceiros.");
            const data = await res.json();
            setPartners(data);
        } catch (e) {
            setErr(errorMessage(e) || "Erro ao carregar parceiros.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchPartners(); // só ao abrir a página
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleOpenCreate = () => {
        setEditingPartner(null);
        setIsDialogOpen(true);
    };

    const handleOpenEdit = (partner: Partner) => {
        setEditingPartner(partner);
        setIsDialogOpen(true);
    };

    const handleDelete = async (id: number) => {
        const result = await Swal.fire({
            title: "Tem a certeza?",
            text: "Deseja mesmo eliminar este parceiro?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            cancelButtonColor: "#3085d6",
            confirmButtonText: "Sim, eliminar!",
            cancelButtonText: "Cancelar"
        });
        if (!result.isConfirmed) return;

        try {
            const res = await authFetch(`/dashboard/partners/${id}`, {
                method: "DELETE",
            });
            if (!res.ok) throw new Error("Erro ao eliminar parceiro.");
            setPartners(prev => prev.filter(p => p.id !== id));
        } catch (e) {
            Swal.fire({ icon: "error", title: "Erro", text: errorMessage(e) || "Erro ao eliminar parceiro.", confirmButtonColor: "#3085d6" });
        }
    };

    const handleToggleArchive = async (partner: Partner) => {
        const archiving = partner.status !== "ARCHIVED";
        const nextStatus = archiving ? "ARCHIVED" : "ACTIVE";
        if (archiving) {
            const result = await Swal.fire({
                title: "Arquivar parceiro?",
                text: "O parceiro deixa de aparecer no site, mas fica guardado no painel.",
                icon: "warning",
                showCancelButton: true,
                confirmButtonColor: "#d33",
                cancelButtonColor: "#3085d6",
                confirmButtonText: "Sim, arquivar",
                cancelButtonText: "Cancelar",
            });
            if (!result.isConfirmed) return;
        }
        try {
            const res = await authFetch(endpoints.partners.updateStatus(partner.id!), {
                method: "PATCH",
                body: JSON.stringify({ status: nextStatus }),
            });
            if (!res.ok) throw new Error("Erro ao atualizar estado.");
            const updated = await res.json();
            setPartners(prev => prev.map(p => p.id === partner.id ? updated : p));
        } catch (e) {
            Swal.fire({ icon: "error", title: "Erro", text: errorMessage(e) || "Erro ao atualizar estado do parceiro.", confirmButtonColor: "#3085d6" });
        }
    };

    const handleSubmit = async (data: Partner, logo?: File) => {
        setIsSubmitting(true);
        try {
            const isEdit = !!editingPartner;
            const url = isEdit ? `/dashboard/partners/${editingPartner.id}` : "/dashboard/partners";
            const method = isEdit ? "PUT" : "POST";

            const formData = new FormData();
            formData.append("partner", new Blob([JSON.stringify(data)], { type: "application/json" }));

            if (logo) {
                formData.append("file", logo);
            }

            const res = await authFetch(url, {
                method,
                body: formData,
            });

            if (!res.ok) throw new Error("Erro ao guardar parceiro.");
            const result = await res.json();

            if (isEdit) {
                setPartners(prev => prev.map(p => p.id === result.id ? result : p));
            } else {
                setPartners(prev => [result, ...prev]);
            }

            setIsDialogOpen(false);
        } catch (e) {
            Swal.fire({ icon: "error", title: "Erro", text: errorMessage(e) || "Erro ao guardar parceiro.", confirmButtonColor: "#3085d6" });
        } finally {
            setIsSubmitting(false);
        }
    };

    const getImageSrc = (url: string) => {
        if (!url) return "";
        if (url.startsWith('/uploads')) {
            return `${API_BASE_URL}${url}`;
        }
        return url;
    };

    if (loading) {
        return (
            <div>
                <TopNav title="Parceiros" subtitle="Gestão de colaborações" />
                <PageShell>
                    <div className="flex flex-col h-[60vh] items-center justify-center gap-6 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl">
                        <Handshake className="w-10 h-10 text-primary animate-pulse" />
                        <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Listando Parceiros...</p>
                    </div>
                </PageShell>
            </div>
        );
    }

    return (
        <div>
            <TopNav
                title="Parceiros"
                subtitle="Gestão de colaborações"
                right={
                    <button
                        onClick={handleOpenCreate}
                        className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-extrabold uppercase tracking-tight text-white hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 active:scale-95"
                    >
                        <Plus size={16} />
                        <span>Novo Parceiro</span>
                    </button>
                }
            />

            <PageShell>
                {err && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 text-sm font-semibold">{err}</div>
                )}
                <div className="max-w-7xl mx-auto space-y-10">
                    <DataTable
                        columns={[
                            {
                                key: "logoUrl",
                                label: "Logo",
                                render: (row: Partner) => (
                                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-zinc-50 border border-zinc-200 flex items-center justify-center p-2">
                                        {row.logoUrl ? (
                                            <img src={getImageSrc(row.logoUrl)} alt="" className="max-w-full max-h-full object-contain" />
                                        ) : (
                                            <Handshake className="w-5 h-5 text-zinc-300" />
                                        )}
                                    </div>
                                )
                            },
                            { key: "name", label: "Nome" },
                            {
                                key: "websiteUrl",
                                label: "Website",
                                render: (row: Partner) => row.websiteUrl ? (
                                    <a href={row.websiteUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-blue-600 hover:underline">
                                        <Globe size={14} />
                                        <span className="max-w-[200px] truncate">{row.websiteUrl}</span>
                                    </a>
                                ) : <span className="text-zinc-400">-</span>
                            },
                            {
                                key: "status",
                                label: "Estado",
                                render: (row: Partner) => (
                                    row.status === "ARCHIVED" ? (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider shadow-sm border bg-zinc-100 text-zinc-500 border-zinc-200/50">
                                            <Archive size={12} />
                                            Arquivado
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider shadow-sm border bg-emerald-50 text-emerald-600 border-emerald-200/50">
                                            Ativo
                                        </span>
                                    )
                                )
                            },
                            {
                                key: "actions",
                                label: "Ações",
                                render: (row: Partner) => (
                                    <div className="flex justify-end gap-2">
                                        <button
                                            onClick={() => handleOpenEdit(row)}
                                            className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-500 hover:text-primary transition-colors"
                                            title="Editar"
                                        >
                                            <Pencil size={18} />
                                        </button>
                                        <button
                                            onClick={() => handleToggleArchive(row)}
                                            className="p-2 hover:bg-amber-50 rounded-lg text-zinc-500 hover:text-amber-600 transition-colors"
                                            title={row.status === "ARCHIVED" ? "Restaurar" : "Arquivar"}
                                        >
                                            {row.status === "ARCHIVED" ? <ArchiveRestore size={18} /> : <Archive size={18} />}
                                        </button>
                                        <button
                                            onClick={() => handleDelete(row.id!)}
                                            className="p-2 hover:bg-red-50 rounded-lg text-zinc-500 hover:text-red-600 transition-colors"
                                            title="Eliminar"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                )
                            }
                        ]}
                        rows={partners}
                    />
                </div>
            </PageShell>

            <PartnerDialog
                isOpen={isDialogOpen}
                onClose={() => setIsDialogOpen(false)}
                title={editingPartner ? "Editar Parceiro" : "Novo Parceiro"}
            >
                <PartnerForm
                    initialData={editingPartner || undefined}
                    onSubmit={handleSubmit}
                    onCancel={() => setIsDialogOpen(false)}
                    isSubmitting={isSubmitting}
                />
            </PartnerDialog>
        </div>
    );
}
