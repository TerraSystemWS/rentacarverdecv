import type { BookingRow } from "@/lib/api/types";

/** Cinzento das reservas expiradas (gráfico e calendário). */
export const EXPIRED_COLOR = "#9ca3af";

/**
 * Estado a mostrar no painel. A API guarda "CANCELADA" nos dois casos, mas só é
 * cancelada a reserva que foi paga e depois cancelada; a que caiu sem nunca ser
 * paga (fim do prazo de pagamento) é "EXPIRADA". Mesma regra: Booking.statsStatus na API.
 */
export function displayStatus(b: Pick<BookingRow, "status" | "payment_status">): string {
	return b.status === "CANCELADA" && b.payment_status !== "SUCCESS" ? "EXPIRADA" : b.status;
}
