import { SERVER_API_BASE_URL, endpoints } from "@/lib/api/endpoints";
import type { Vehicle } from "@/lib/api/types";
import { vehicleTermKey } from "@/lib/i18n/vehicleTerms";

/** Frota pública, lida no servidor. null = a API não respondeu (≠ frota vazia). */
export async function fetchVehicles(limit = 100, revalidate = 60): Promise<Vehicle[] | null> {
	try {
		const res = await fetch(`${SERVER_API_BASE_URL}${endpoints.vehicles.list(limit)}`, {
			next: { revalidate },
			signal: AbortSignal.timeout(4000),
		});
		const data = res.ok ? await res.json() : null;
		return Array.isArray(data) ? data : null;
	} catch {
		return null;
	}
}

const specKey = (v: Vehicle) =>
	[v.make, v.model, v.year, v.pricePerDay].join("|").toLowerCase() +
	[v.fuelType, v.gearbox, v.classType].map((x) => `|${vehicleTermKey(x)}`).join("");

/**
 * A viatura que representa todas as iguais (mesmo modelo, ano, combustível,
 * caixa, categoria e preço): a de id mais baixo. As outras continuam abertas
 * no site, mas com o canonical nesta e fora do sitemap.
 */
export function canonicalVehicle<T extends Vehicle>(vehicle: T, all: Vehicle[]): Vehicle {
	const key = specKey(vehicle);
	return all.filter((v) => specKey(v) === key).reduce<Vehicle>((a, b) => ((b.id ?? Infinity) < (a.id ?? Infinity) ? b : a), vehicle);
}
