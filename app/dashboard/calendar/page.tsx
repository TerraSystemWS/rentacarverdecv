"use client";

import { errorMessage } from "@/lib/utils/errors";
import { useEffect, useState } from "react";
import { Calendar as BigCalendar, momentLocalizer, Views, View } from "react-big-calendar";
import withDragAndDrop, { type EventInteractionArgs } from "react-big-calendar/lib/addons/dragAndDrop";
import moment from "moment";
import "moment/locale/pt"; // Ensure moment speaks Portuguese
import "react-big-calendar/lib/css/react-big-calendar.css";
import "react-big-calendar/lib/addons/dragAndDrop/styles.css";

import { Calendar as CalendarIcon } from "lucide-react";
import Swal from "sweetalert2";
import TopNav from "@/app/ui/dash/topNav";
import PageShell from "@/app/ui/dash/PageShell";
import { apiFetch } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { BookingRow, ExternalRental } from "@/lib/api/types";
import { displayStatus, EXPIRED_COLOR } from "@/lib/utils/bookingStatus";

// Setup the localizer
moment.locale('pt');
const localizer = momentLocalizer(moment);
const DnDCalendar = withDragAndDrop<CalendarEvent>(BigCalendar);

interface CalendarEvent {
    id: number;
    title: string;
    start: Date;
    end: Date;
    booking: BookingRow;
    resourceId?: number;
    external?: ExternalRental; // aluguer feito por fora (não se arrasta)
}

export default function CalendarPage() {
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentView, setCurrentView] = useState<View>(Views.MONTH);
    const [currentDate, setCurrentDate] = useState<Date>(new Date());

    async function fetchBookings() {
        setLoading(true);
        try {
            const [data, external] = await Promise.all([
                apiFetch<BookingRow[]>(endpoints.bookings.list(1000)),
                apiFetch<ExternalRental[]>(endpoints.externalRentals.list("ALL")).catch(() => [] as ExternalRental[]),
            ]);
            const externalEvents: CalendarEvent[] = external
                .filter((x) => x.status === "ACTIVE")
                .map((x) => ({
                    id: -x.id, // não colide com os ids das reservas
                    title: `${x.vehicleName} - Por fora · ${x.sourceLabel}${x.customerName ? ` (${x.customerName})` : ""}`,
                    start: new Date(x.startDate),
                    end: new Date(x.endDate),
                    booking: { status: "EXTERNAL", vehicle_id: x.vehicleId } as unknown as BookingRow,
                    resourceId: x.vehicleId,
                    external: x,
                }));
            const calendarEvents = data.map((b) => ({
                id: b.id,
                title: `${b.vehicle_title} - ${b.customer_name} (${displayStatus(b)})`,
                start: new Date(b.start_at),
                end: new Date(b.end_at),
                booking: b,
                resourceId: b.vehicle_id,
            }));
            setEvents([...calendarEvents, ...externalEvents]);
        } catch (e) {
            console.error("Failed to load bookings for calendar", e);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchBookings();
    }, []);

    const handleEventDrop = async ({ event, ...times }: EventInteractionArgs<CalendarEvent>) => {
        const start = new Date(times.start);
        const end = new Date(times.end);
        const targetEvent = event;
        const updatedEvents = events.map(ev =>
            ev.id === targetEvent.id ? { ...ev, start, end } : ev
        );
        setEvents(updatedEvents); // Optimistic UI update

        try {
            // Push update to backend
            const payload = {
                vehicleId: targetEvent.booking.vehicle_id,
                startDate: start.toISOString(),
                endDate: end.toISOString(),
                status: targetEvent.booking.status
            };

            await apiFetch(endpoints.bookings.update(targetEvent.id), {
                method: "PUT",
                body: JSON.stringify(payload)
            });
            // Re-fetch to normalize formatting and ensure total_price recalculation propagates 
            // if we needed to display it, but optimistic update is usually fine.
            fetchBookings();
        } catch (error) {
            console.error("Failed to update booking dates", error);
            // Revert changes on fail
            fetchBookings();
            Swal.fire({ icon: "error", title: "Erro", text: errorMessage(error) || "Erro ao tentar atualizar as datas da reserva.", confirmButtonColor: "#3085d6" });
        }
    };

    const handleEventResize = async ({ event, start, end }: EventInteractionArgs<CalendarEvent>) => {
        // Equivalent to drop for now, updates dates.
        handleEventDrop({ event, start, end });
    };

    // Style events based on booking status — mesma paleta usada em
    // bookings/page.tsx e RevenueOverview.tsx.
    const eventPropGetter = (event: CalendarEvent) => {
        let backgroundColor = '#3b82f6'; // fallback: blue
        switch (event.external ? 'EXTERNAL' : displayStatus(event.booking)) {
            case 'PENDENTE':
                backgroundColor = '#f59e0b'; // amber
                break;
            case 'APROVADA':
                backgroundColor = '#3b82f6'; // blue
                break;
            case 'PAGA':
                backgroundColor = '#8b5cf6'; // violet
                break;
            case 'EM_CURSO':
                backgroundColor = '#6366f1'; // indigo
                break;
            case 'CONCLUÍDA':
                backgroundColor = '#10b981'; // emerald
                break;
            case 'CANCELADA':
                backgroundColor = '#ef4444'; // red
                break;
            case 'EXPIRADA':
                backgroundColor = EXPIRED_COLOR; // cinzento: nunca foi paga
                break;
            case 'EXTERNAL':
                backgroundColor = '#475569'; // slate: alugado por fora
                break;
        }
        return { style: { backgroundColor } };
    };

    // Reservas já pagas (ou além) só progridem por "Pegou"/"Devolveu" no
    // painel de reservas — arrastar no calendário deixaria de funcionar
    // (backend bloqueia com 409), por isso desliga-se visualmente aqui.
    const draggableAccessor = (event: CalendarEvent) =>
        !event.external && (event.booking.status === 'PENDENTE' || event.booking.status === 'APROVADA');

    return (
        <div>
            <TopNav
                title="Calendário de Alugueres"
                subtitle="Visão geral e remarcações"
            />
            <PageShell>
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 h-[800px]">
                    {loading ? (
                        <div className="flex flex-col h-full items-center justify-center gap-6">
                            <CalendarIcon className="w-10 h-10 text-primary animate-pulse" />
                            <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">A carregar calendário...</p>
                        </div>
                    ) : (
                        <DnDCalendar
                            localizer={localizer}
                            events={events}
                            onEventDrop={handleEventDrop}
                            onEventResize={handleEventResize}
                            resizable
                            style={{ height: '100%' }}
                            view={currentView}
                            onView={(view) => setCurrentView(view)}
                            date={currentDate}
                            onNavigate={(date) => setCurrentDate(date)}
                            views={[Views.MONTH, Views.WEEK, Views.DAY]}
                            eventPropGetter={eventPropGetter}
                            draggableAccessor={draggableAccessor}
                            resizableAccessor={draggableAccessor}
                            messages={{
                                next: "Seguinte",
                                previous: "Anterior",
                                today: "Hoje",
                                month: "Mês",
                                week: "Semana",
                                day: "Dia",
                                agenda: "Agenda",
                                date: "Data",
                                time: "Hora",
                                event: "Reserva",
                                noEventsInRange: "Sem reservas neste período."
                            }}
                        />
                    )}
                </div>
            </PageShell>
        </div>
    );
}
