"use client";

import { errorMessage } from "@/lib/utils/errors";
import { useEffect, useState } from "react";
import { Car, Plus, Pencil, Trash2, Power, PowerOff, Archive, ArchiveRestore } from "lucide-react";
import Swal from "sweetalert2";
import TopNav from "@/app/ui/dash/topNav";
import PageShell from "@/app/ui/dash/PageShell";
import DataTable from "@/app/ui/dash/DataTable";
import VehicleDialog from "./_components/vehicle-dialog";
import VehicleForm from "./_components/vehicle-form";
import { apiFetch } from "@/lib/api/client";
import { endpoints, API_BASE_URL } from "@/lib/api/endpoints";
import { useAuth } from "@/app/auth/AuthContext";
import { can } from "@/lib/auth/staffLevel";
import { Vehicle } from "@/lib/api/types";

export default function VehiclesPage() {
    // Criar, editar, arquivar e apagar viaturas: só com "vehicles.manage".
    const isAgent = !can(useAuth().user, "vehicles.manage");
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [loading, setLoading] = useState(true);
    const [err, setErr] = useState<string | null>(null);

    // Dialog State
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

    const [searchQuery, setSearchQuery] = useState("");

    async function fetchVehicles() {
        setLoading(true);
        setErr(null);
        try {
            const data = await apiFetch<Vehicle[]>(endpoints.vehicles.dashboardList);
            setVehicles(data);
        } catch (e) {
            setErr(errorMessage(e) || "Erro ao carregar veículos.");
        } finally {
            setLoading(false);
        }
    }

    const handleToggleAvailability = async (vehicle: Vehicle) => {
        const nextAvailable = !vehicle.available;
        setVehicles(prev => prev.map(v => v.id === vehicle.id ? { ...v, available: nextAvailable } : v));
        try {
            await apiFetch(endpoints.vehicles.updateAvailability(vehicle.id!), {
                method: "PATCH",
                body: JSON.stringify({ available: nextAvailable }),
            });
        } catch (e) {
            setVehicles(prev => prev.map(v => v.id === vehicle.id ? { ...v, available: !nextAvailable } : v));
            Swal.fire({ icon: "error", title: "Erro", text: errorMessage(e) || "Erro ao atualizar disponibilidade.", confirmButtonColor: "#3085d6" });
        }
    };

    const handleToggleArchive = async (vehicle: Vehicle) => {
        const archiving = vehicle.status !== "ARCHIVED";
        const nextStatus = archiving ? "ARCHIVED" : "ACTIVE";
        if (archiving) {
            const result = await Swal.fire({
                title: "Arquivar veículo?",
                text: "O veículo deixa de aparecer no site e nas listagens, mas o histórico de reservas e faturas mantém-se intacto.",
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
            const updated = await apiFetch<Vehicle>(endpoints.vehicles.updateStatus(vehicle.id!), {
                method: "PATCH",
                body: JSON.stringify({ status: nextStatus }),
            });
            setVehicles(prev => prev.map(v => v.id === vehicle.id ? updated : v));
        } catch (e) {
            Swal.fire({ icon: "error", title: "Erro", text: errorMessage(e) || "Erro ao atualizar estado do veículo.", confirmButtonColor: "#3085d6" });
        }
    };

    useEffect(() => {
        fetchVehicles();
    }, []);

    // Atalho "Adicionar Veículo" da página inicial do painel: /dashboard/vehicles?novo=1 abre logo o formulário.
    useEffect(() => {
        if (new URLSearchParams(window.location.search).get("novo") === "1") {
            setEditingVehicle(null);
            setIsDialogOpen(true);
            window.history.replaceState(null, "", window.location.pathname);
        }
    }, []);

    const handleOpenCreate = () => {
        setEditingVehicle(null);
        setIsDialogOpen(true);
    };

    const handleOpenEdit = (vehicle: Vehicle) => {
        setEditingVehicle(vehicle);
        setIsDialogOpen(true);
    };

    const handleDelete = async (id: number) => {
        const result = await Swal.fire({
            title: "Tem a certeza?",
            text: "Deseja mesmo eliminar este veículo?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            cancelButtonColor: "#3085d6",
            confirmButtonText: "Sim, eliminar!",
            cancelButtonText: "Cancelar"
        });
        if (!result.isConfirmed) return;

        try {
            await apiFetch(endpoints.vehicles.delete(id), {
                method: "DELETE",
            });
            setVehicles(prev => prev.filter(v => v.id !== id));
        } catch (e) {
            Swal.fire({ icon: "error", title: "Erro", text: errorMessage(e) || "Erro ao eliminar veículo.", confirmButtonColor: "#3085d6" });
        }
    };

    const handleSubmit = async (data: Vehicle, images?: File[]) => {
        setIsSubmitting(true);
        try {
            const isEdit = !!editingVehicle;
            const url = isEdit ? endpoints.vehicles.update(editingVehicle.id!) : endpoints.vehicles.create;
            const method = isEdit ? "PUT" : "POST";

            // We need to use FormData for images
            const formData = new FormData();

            // Simple approach: send JSON for data and files for images
            formData.append("vehicle", new Blob([JSON.stringify(data)], { type: "application/json" }));

            if (images && images.length > 0) {
                images.forEach((image) => {
                    formData.append("images", image);
                });
            }

            const result = await apiFetch<Vehicle>(url, {
                method,
                body: formData,
            });

            if (isEdit) {
                setVehicles(prev => prev.map(v => v.id === result.id ? result : v));
            } else {
                setVehicles(prev => [result, ...prev]);
            }

            setIsDialogOpen(false);
        } catch (e) {
            console.error("Error submitting vehicle:", e);
            Swal.fire({ icon: "error", title: "Erro", text: errorMessage(e) || "Erro ao guardar veículo.", confirmButtonColor: "#3085d6" });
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

    const filteredVehicles = vehicles.filter(v =>
        (v.licensePlate || "").toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (loading) {
        return (
            <div>
                <TopNav title="Veículos" subtitle="Gestão da frota" />
                <PageShell>
                    <div className="flex flex-col h-[60vh] items-center justify-center gap-6 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl">
                        <Car className="w-10 h-10 text-primary animate-pulse" />
                        <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Listando Veículos...</p>
                    </div>
                </PageShell>
            </div>
        );
    }

    return (
        <div>
            <TopNav
                title="Veículos"
                subtitle="Gestão da frota"
                right={isAgent ? undefined : (
                    <button
                        onClick={handleOpenCreate}
                        className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-extrabold uppercase tracking-tight text-white hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 active:scale-95"
                    >
                        <Plus size={16} />
                        <span>Novo Veículo</span>
                    </button>
                )}
            />

            <PageShell>
                {err && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 text-sm font-semibold">{err}</div>
                )}
                <div className="max-w-7xl mx-auto space-y-10">
                    <div className="flex items-center justify-end">
                        <div className="relative w-full max-w-sm">
                            <input
                                type="text"
                                placeholder="Pesquisar por matrícula..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-4 pr-10 py-2.5 text-sm rounded-xl border border-zinc-200 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-50"
                            />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400">
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
                            </div>
                        </div>
                    </div>

                    <DataTable
                        columns={[
                            {
                                key: "images",
                                label: "Imagem",
                                render: (row: Vehicle) => {
                                    const firstImg = row.images?.[0]?.url;
                                    return (
                                        <div className="w-16 h-10 rounded-lg overflow-hidden bg-zinc-100 border border-zinc-200 shadow-sm relative group cursor-zoom-in">
                                            {firstImg ? (
                                                <img
                                                    src={getImageSrc(firstImg)}
                                                    alt=""
                                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                                                />
                                            ) : (
                                                <div className="flex items-center justify-center h-full">
                                                    <Car className="w-4 h-4 text-zinc-300" />
                                                </div>
                                            )}
                                        </div>
                                    );
                                }
                            },
                            { key: "make", label: "Marca" },
                            { key: "model", label: "Modelo" },
                            { key: "year", label: "Ano" },
                            { key: "licensePlate", label: "Matrícula" },
                            {
                                key: "pricePerDay",
                                label: "Preço/Dia",
                                render: (row: Vehicle) => (
                                    <span className="font-bold text-zinc-900 dark:text-zinc-50">
                                        {row.pricePerDay?.toLocaleString('pt-CV', { style: 'currency', currency: 'CVE' })}
                                    </span>
                                )
                            },
                            {
                                key: "available",
                                label: "Disponibilidade",
                                render: (row: Vehicle) => {
                                    if (row.status === "ARCHIVED") {
                                        return (
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider shadow-sm border bg-zinc-100 text-zinc-500 border-zinc-200/50">
                                                <Archive size={12} />
                                                Arquivada
                                            </span>
                                        );
                                    }
                                    return (
                                        <button
                                            onClick={() => handleToggleAvailability(row)}
                                            title={row.available ? "Marcar como indisponível" : "Marcar como disponível"}
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider shadow-sm border transition-colors ${row.available
                                                ? "bg-emerald-50 text-emerald-600 border-emerald-200/50 hover:bg-emerald-100"
                                                : "bg-amber-50 text-amber-600 border-amber-200/50 hover:bg-amber-100"
                                                }`}
                                        >
                                            {row.available ? <Power size={12} /> : <PowerOff size={12} />}
                                            {row.available ? "Disponível" : "Em Manutenção"}
                                        </button>
                                    );
                                }
                            },
                            {
                                key: "actions",
                                label: "Ações",
                                // Agentes: só o estado (disponível/manutenção), na coluna Estado.
                                render: (row: Vehicle) => isAgent ? <span className="text-xs text-zinc-400">—</span> : (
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
                                            title="Eliminar (só se nunca teve reservas)"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                )
                            }
                        ]}
                        rows={filteredVehicles}
                    />
                </div>
            </PageShell>

            <VehicleDialog
                isOpen={isDialogOpen}
                onClose={() => setIsDialogOpen(false)}
                title={editingVehicle ? "Editar Veículo" : "Novo Veículo"}
            >
                <VehicleForm
                    initialData={editingVehicle || undefined}
                    onSubmit={handleSubmit}
                    onCancel={() => setIsDialogOpen(false)}
                    isSubmitting={isSubmitting}
                />
            </VehicleDialog>
        </div>
    );
}
