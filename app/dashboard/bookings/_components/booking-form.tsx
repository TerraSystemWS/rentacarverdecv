"use client";

import { errorMessage } from "@/lib/utils/errors";
import { useState, useEffect } from "react";
import { Car, User, Calendar, Clock, MapPin, UserPlus } from "lucide-react";
import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { Vehicle, UserRow } from "@/lib/api/types";
import { cvToIso, isoToCv } from "@/lib/utils/cvTime";
import { useRentalLocations } from "@/lib/api/useRentalLocations";
import CreateClientDialog from "@/app/dashboard/users/_components/create-client-dialog";

export type BookingFormData = {
    userId: string;
    vehicleId: number;
    startDate: string;
    endDate: string;
    pickupLocationId?: number;
    returnLocationId?: number;
};

interface BookingFormProps {
    onSubmit: (data: BookingFormData) => Promise<void>;
    onCancel: () => void;
    isSubmitting: boolean;
    initialData?: { userId?: string; vehicleId?: string; start_at?: string; end_at?: string; pickup_location?: string | null; return_location?: string | null };
}

export default function BookingForm({ onSubmit, onCancel, isSubmitting, initialData }: BookingFormProps) {
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [customers, setCustomers] = useState<UserRow[]>([]);
    const [loadingData, setLoadingData] = useState(true);
    const [bookedIntervals, setBookedIntervals] = useState<{ start: Date; end: Date }[]>([]);
    const [isClientDialogOpen, setIsClientDialogOpen] = useState(false);
    const [createdClientNote, setCreatedClientNote] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        userId: initialData?.userId || "",
        vehicleId: initialData?.vehicleId || "",
        // Data e hora sempre em hora de Cabo Verde (lib/utils/cvTime.ts) — antes
        // a data vinha em UTC e a hora no fuso do browser, e não batiam certo.
        startDate: initialData?.start_at ? isoToCv(initialData.start_at).date : "",
        startTime: initialData?.start_at ? isoToCv(initialData.start_at).time : "10:00",
        endDate: initialData?.end_at ? isoToCv(initialData.end_at).date : "",
        endTime: initialData?.end_at ? isoToCv(initialData.end_at).time : "10:00",
        // Ids da lista Operações → Locais; vazio ao editar = mantém o local atual.
        pickupLocationId: "",
        returnLocationId: "",
    });
    const { locations, loading: locationsLoading } = useRentalLocations();

    // Nova reserva: pré-seleciona o primeiro local para levantamento e devolução.
    useEffect(() => {
        if (initialData || locations.length === 0) return;
        setFormData(prev => ({
            ...prev,
            pickupLocationId: prev.pickupLocationId || String(locations[0].id),
            returnLocationId: prev.returnLocationId || String(locations[0].id),
        }));
    }, [locations, initialData]);

    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function loadOptions() {
            setLoadingData(true);
            try {
                const [vData, uData] = await Promise.all([
                    apiFetch<Vehicle[]>(endpoints.vehicles.dashboardList), // a lista pública não traz a matrícula
                    apiFetch<UserRow[]>(endpoints.users.list(100))
                ]);
                setVehicles(vData.filter(v => v.available && v.status === "ACTIVE"));
                setCustomers(uData.filter(u => !u.roles?.some(r => r === "ROLE_ADMIN")));
            } catch (err) {
                console.error("Failed to load form options", err);
            } finally {
                setLoadingData(false);
            }
        }
        loadOptions();
    }, []);

    // Ao editar uma reserva existente, as datas atuais dessa própria reserva
    // fazem parte do intervalo "ocupado" devolvido pelo backend, por isso a
    // verificação no cliente só se aplica a novas reservas (o backend valida
    // sempre, excluindo a própria reserva no caso de edição).
    useEffect(() => {
        if (!formData.vehicleId || initialData) {
            setBookedIntervals([]);
            return;
        }
        let cancelled = false;
        apiFetch<{ startDate: string; endDate: string }[]>(
            endpoints.vehicles.bookedDates(parseInt(formData.vehicleId))
        )
            .then((data) => {
                if (cancelled) return;
                setBookedIntervals((data || []).map(d => ({ start: new Date(d.startDate), end: new Date(d.endDate) })));
            })
            .catch(() => setBookedIntervals([]));
        return () => { cancelled = true; };
    }, [formData.vehicleId, initialData]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!formData.userId || !formData.vehicleId || !formData.startDate || !formData.endDate
            || (!initialData && (!formData.pickupLocationId || !formData.returnLocationId))) {
            setError("Por favor preencha todos os campos obrigatórios.");
            return;
        }

        const start = cvToIso(formData.startDate, formData.startTime);
        const end = cvToIso(formData.endDate, formData.endTime);

        if (new Date(start) >= new Date(end)) {
            setError("A data de entrega deve ser posterior à data de levantamento.");
            return;
        }

        if (!initialData && bookedIntervals.some(b => new Date(start) < b.end && new Date(end) > b.start)) {
            setError("Este veículo já está ocupado nesse período (reservado ou alugado por fora).");
            return;
        }

        try {
            await onSubmit({
                userId: formData.userId,
                vehicleId: parseInt(formData.vehicleId),
                startDate: start,
                endDate: end,
                pickupLocationId: formData.pickupLocationId ? Number(formData.pickupLocationId) : undefined,
                returnLocationId: formData.returnLocationId ? Number(formData.returnLocationId) : undefined,
            });
        } catch (err) {
            setError(errorMessage(err) || "Ocorreu um erro ao processar a reserva.");
        }
    };

    if (loadingData) {
        return (
            <div className="flex items-center justify-center p-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <>
        <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg font-medium">
                    {error}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Customer Selection */}
                <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-tight text-gray-400">Cliente</label>
                    <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <select
                            required
                            className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 focus:bg-white focus:outline-none transition-all appearance-none"
                            value={formData.userId}
                            onChange={(e) => setFormData({ ...formData, userId: e.target.value })}
                        >
                            <option value="">Selecionar Cliente...</option>
                            {customers.map(c => (
                                // Conta por confirmar: a API recusa a reserva até o cliente abrir o link do email.
                                <option key={c.id} value={c.id} disabled={c.email_verified === false && c.id !== initialData?.userId}>
                                    {c.full_name} ({c.email}){c.email_verified === false ? " — por confirmar" : ""}
                                </option>
                            ))}
                        </select>
                    </div>
                    {!initialData && (
                        <button
                            type="button"
                            onClick={() => setIsClientDialogOpen(true)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                        >
                            <UserPlus size={14} />
                            Cliente não está na lista? Criar cliente
                        </button>
                    )}
                    {createdClientNote && (
                        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2 m-0">{createdClientNote}</p>
                    )}
                </div>

                {/* Vehicle Selection */}
                <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-tight text-gray-400">Veículo</label>
                    <div className="relative">
                        <Car className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <select
                            required
                            className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 focus:bg-white focus:outline-none transition-all appearance-none"
                            value={formData.vehicleId}
                            onChange={(e) => setFormData({ ...formData, vehicleId: e.target.value })}
                        >
                            <option value="">Selecionar Veículo...</option>
                            {vehicles.map(v => (
                                <option key={v.id} value={v.id}>{v.make} {v.model} - {v.licensePlate}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Start Date & Time */}
                <div className="space-y-3">
                    <label className="text-xs font-bold uppercase tracking-tight text-gray-400">Levantamento</label>
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                type="date"
                                required
                                className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 focus:bg-white focus:outline-none transition-all"
                                value={formData.startDate}
                                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                            />
                        </div>
                        <div className="relative w-32">
                            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                type="time"
                                required
                                className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 focus:bg-white focus:outline-none transition-all"
                                value={formData.startTime}
                                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                            />
                        </div>
                    </div>
                    {formData.startDate && (
                        <p className="text-[10px] font-bold text-primary mt-1 px-1 italic">
                            Selecionado: {formData.startDate.split('-').reverse().join('/')}
                        </p>
                    )}
                </div>

                {/* End Date & Time */}
                <div className="space-y-3">
                    <label className="text-xs font-bold uppercase tracking-tight text-gray-400">Entrega</label>
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                type="date"
                                required
                                className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 focus:bg-white focus:outline-none transition-all"
                                value={formData.endDate}
                                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                            />
                        </div>
                        <div className="relative w-32">
                            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                            <input
                                type="time"
                                required
                                className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 focus:bg-white focus:outline-none transition-all"
                                value={formData.endTime}
                                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                            />
                        </div>
                    </div>
                    {formData.endDate && (
                        <p className="text-[10px] font-bold text-primary mt-1 px-1 italic">
                            Selecionado: {formData.endDate.split('-').reverse().join('/')}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-tight text-gray-400">Local de levantamento</label>
                    <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <select
                            required={!initialData}
                            disabled={locationsLoading}
                            className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 focus:bg-white focus:outline-none transition-all appearance-none"
                            value={formData.pickupLocationId}
                            onChange={(e) => setFormData({ ...formData, pickupLocationId: e.target.value })}
                        >
                            <option value="">
                                {locationsLoading
                                    ? "A carregar locais..."
                                    : initialData?.pickup_location
                                        ? `Manter: ${initialData.pickup_location}`
                                        : "Selecionar Local..."}
                            </option>
                            {locations.map(l => (
                                <option key={l.id} value={l.id}>{l.name}</option>
                            ))}
                        </select>
                    </div>
                    {!locationsLoading && locations.length === 0 && (
                        <p className="text-[11px] font-semibold text-red-600 px-1">
                            Não há locais ativos. Crie um em Operações → Locais.
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-tight text-gray-400">Local de devolução</label>
                    <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <select
                            required={!initialData}
                            disabled={locationsLoading}
                            className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 focus:bg-white focus:outline-none transition-all appearance-none"
                            value={formData.returnLocationId}
                            onChange={(e) => setFormData({ ...formData, returnLocationId: e.target.value })}
                        >
                            <option value="">
                                {locationsLoading
                                    ? "A carregar locais..."
                                    : initialData?.return_location
                                        ? `Manter: ${initialData.return_location}`
                                        : "Selecionar Local..."}
                            </option>
                            {locations.map(l => (
                                <option key={l.id} value={l.id}>{l.name}</option>
                            ))}
                        </select>
                    </div>
                    {!locationsLoading && locations.length === 0 && (
                        <p className="text-[11px] font-semibold text-red-600 px-1">
                            Não há locais ativos. Crie um em Operações → Locais.
                        </p>
                    )}
                </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-6 border-t mt-8">
                <button
                    type="button"
                    onClick={onCancel}
                    disabled={isSubmitting}
                    className="px-6 py-2.5 text-sm font-bold text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
                >
                    Cancelar
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center gap-2 rounded-lg bg-primary px-8 py-2.5 text-sm font-extrabold text-white hover:bg-primary/90 disabled:opacity-50 shadow-lg shadow-primary/20 transition-all active:scale-95"
                >
                    {isSubmitting ? "A processar..." : initialData ? "Atualizar Reserva" : "Confirmar Aluguer"}
                </button>
            </div>
        </form>
        <CreateClientDialog
            isOpen={isClientDialogOpen}
            onClose={() => setIsClientDialogOpen(false)}
            onCreated={(created) => {
                setCustomers(prev => [created, ...prev]);
                setCreatedClientNote(`${created.full_name} foi criado e recebeu um email para confirmar a conta. A reserva em nome dele fica possível depois de confirmar (volte a abrir este formulário).`);
            }}
        />
        </>
    );
}
