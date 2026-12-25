"use client";

import { errorMessage } from "@/lib/utils/errors";
import { useEffect, useState } from "react";
import { UserSquare2, Plus, Pencil, Trash2, Archive, ArchiveRestore } from "lucide-react";
import Swal from "sweetalert2";
import TopNav from "@/app/ui/dash/topNav";
import PageShell from "@/app/ui/dash/PageShell";
import DataTable from "@/app/ui/dash/DataTable";
import DriverDialog from "./_components/driver-dialog";
import DriverForm from "./_components/driver-form";
import { useAuth } from "@/app/auth/AuthContext";
import { endpoints, API_BASE_URL } from "@/lib/api/endpoints";
import { Driver } from "@/lib/api/types";

export default function DriversPage() {
    const { authFetch } = useAuth();
    const [drivers, setDrivers] = useState<Driver[]>([]);
    const [loading, setLoading] = useState(true);
    const [err, setErr] = useState<string | null>(null);

    // Dialog State
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [editingDriver, setEditingDriver] = useState<Driver | null>(null);

    async function fetchDrivers() {
        setLoading(true);
        setErr(null);
        try {
            const res = await authFetch(endpoints.drivers.dashboard);
            if (!res.ok) throw new Error("Erro ao carregar motoristas.");
            const data = await res.json();
            setDrivers(data);
        } catch (e) {
            setErr(errorMessage(e) || "Erro ao carregar motoristas.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchDrivers(); // só ao abrir a página
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleOpenCreate = () => {
        setEditingDriver(null);
        setIsDialogOpen(true);
    };

    const handleOpenEdit = (driver: Driver) => {
        setEditingDriver(driver);
        setIsDialogOpen(true);
    };

    const handleDelete = async (id: number) => {
        const result = await Swal.fire({
            title: "Tem a certeza?",
            text: "Deseja mesmo eliminar este motorista?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            cancelButtonColor: "#3085d6",
            confirmButtonText: "Sim, eliminar!",
            cancelButtonText: "Cancelar"
        });
        if (!result.isConfirmed) return;

        try {
            const res = await authFetch(`/dashboard/drivers/${id}`, {
                method: "DELETE",
            });
            if (!res.ok) throw new Error("Erro ao eliminar motorista.");
            setDrivers(prev => prev.filter(p => p.id !== id));
        } catch (e) {
            Swal.fire({ icon: "error", title: "Erro", text: errorMessage(e) || "Erro ao eliminar motorista.", confirmButtonColor: "#3085d6" });
        }
    };

    const handleToggleArchive = async (driver: Driver) => {
        const archiving = driver.status !== "ARCHIVED";
        const nextStatus = archiving ? "ARCHIVED" : "ACTIVE";
        if (archiving) {
            const result = await Swal.fire({
                title: "Arquivar motorista?",
                text: "O motorista deixa de aparecer no site, mas fica guardado no painel.",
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
            const res = await authFetch(endpoints.drivers.updateStatus(driver.id!), {
                method: "PATCH",
                body: JSON.stringify({ status: nextStatus }),
            });
            if (!res.ok) throw new Error("Erro ao atualizar estado.");
            const updated = await res.json();
            setDrivers(prev => prev.map(d => d.id === driver.id ? updated : d));
        } catch (e) {
            Swal.fire({ icon: "error", title: "Erro", text: errorMessage(e) || "Erro ao atualizar estado do motorista.", confirmButtonColor: "#3085d6" });
        }
    };

    const handleSubmit = async (data: Driver, image?: File) => {
        setIsSubmitting(true);
        try {
            const isEdit = !!editingDriver;
            const url = isEdit ? `/dashboard/drivers/${editingDriver.id}` : "/dashboard/drivers";
            const method = isEdit ? "PUT" : "POST";

            const formData = new FormData();
            formData.append("name", data.name);
            formData.append("description", data.description);
            formData.append("translations", JSON.stringify(data.translations ?? {}));

            if (image) {
                formData.append("image", image);
            } else if (data.imageUrl) {
                formData.append("imageUrl", data.imageUrl);
            }

            const res = await authFetch(url, {
                method,
                body: formData,
            });

            if (!res.ok) throw new Error("Erro ao guardar motorista.");
            const result = await res.json();

            if (isEdit) {
                setDrivers(prev => prev.map(p => p.id === result.id ? result : p));
            } else {
                setDrivers(prev => [result, ...prev]);
            }

            setIsDialogOpen(false);
        } catch (e) {
            Swal.fire({ icon: "error", title: "Erro", text: errorMessage(e) || "Erro ao guardar motorista.", confirmButtonColor: "#3085d6" });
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
                <TopNav title="Motoristas" subtitle="Gestão de motoristas" />
                <PageShell>
                    <div className="flex flex-col h-[60vh] items-center justify-center gap-6 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl">
                        <UserSquare2 className="w-10 h-10 text-primary animate-pulse" />
                        <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Listando Motoristas...</p>
                    </div>
                </PageShell>
            </div>
        );
    }

    return (
        <div>
            <TopNav
                title="Motoristas"
                subtitle="Gestão de motoristas"
                right={
                    <button
                        onClick={handleOpenCreate}
                        className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-extrabold uppercase tracking-tight text-white hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 active:scale-95"
                    >
                        <Plus size={16} />
                        <span>Novo Motorista</span>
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
                                key: "imageUrl",
                                label: "Foto",
                                render: (row: Driver) => (
                                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-zinc-50 border border-zinc-200 flex items-center justify-center">
                                        {row.imageUrl ? (
                                            <img src={getImageSrc(row.imageUrl)} alt={row.name} className="max-w-7xl mx-auto space-y-10" />
                                        ) : (
                                            <img
                                                src="/assets/images/driver/avatar-placeholder.png"
                                                alt="Default"
                                                className="max-w-7xl mx-auto space-y-10"
                                            />
                                        )}
                                    </div>
                                )
                            },
                            { key: "name", label: "Nome" },
                            {
                                key: "description",
                                label: "Descrição",
                                render: (row: Driver) => <span className="text-zinc-500 truncate max-w-[300px] inline-block">{row.description}</span>
                            },
                            {
                                key: "status",
                                label: "Estado",
                                render: (row: Driver) => (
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
                                render: (row: Driver) => (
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
                        rows={drivers}
                    />
                </div>
            </PageShell>

            <DriverDialog
                isOpen={isDialogOpen}
                onClose={() => setIsDialogOpen(false)}
                title={editingDriver ? "Editar Motorista" : "Novo Motorista"}
            >
                <DriverForm
                    initialData={editingDriver || undefined}
                    onSubmit={handleSubmit}
                    onCancel={() => setIsDialogOpen(false)}
                    isSubmitting={isSubmitting}
                />
            </DriverDialog>
        </div>
    );
}
