import { SERVER_API_BASE_URL, endpoints } from "@/lib/api/endpoints";
import type { CompanyProfile, Vehicle } from "@/lib/api/types";
import { SITE_URL } from "@/i18n/paths";
import { socialUrl } from "@/lib/utils/socialLinks";

export const BUSINESS_ID = `${SITE_URL}/#empresa`;

async function get<T>(path: string): Promise<T | null> {
	try {
		const res = await fetch(`${SERVER_API_BASE_URL}${path}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(2000) });
		return res.ok ? await res.json() : null;
	} catch {
		return null;
	}
}

/**
 * Ficha da empresa para o Google (AutoRental), com o que está no painel
 * (Conteúdo → Contacto e Definições). O horário não existe no painel: está
 * aqui (segunda a sábado, 8h-19h; domingo fechado) e, escrito para os
 * visitantes, em messages/*.json → "openingHours". Mudar nos dois sítios.
 */
export async function businessJsonLd(vehicles: Vehicle[] | null): Promise<Record<string, unknown>> {
	const [company, content] = await Promise.all([
		get<CompanyProfile>(endpoints.companyProfile.public),
		get<{ contact?: { address?: string; phone?: string; email?: string } }>(endpoints.content.public),
	]);
	const contact = content?.contact;
	const prices = (vehicles ?? []).map((v) => v.pricePerDay).filter((p) => p > 0);
	const sameAs = (["facebookUrl", "instagramUrl", "twitterUrl"] as const).map((k) => socialUrl(k, company?.[k])).filter(Boolean);
	return {
		"@context": "https://schema.org",
		"@type": "AutoRental",
		"@id": BUSINESS_ID,
		name: "Rent a Car Verde",
		legalName: company?.legalName || undefined,
		taxID: company?.nif || undefined,
		url: SITE_URL,
		image: `${SITE_URL}/og-image.png`,
		telephone: contact?.phone || undefined,
		email: contact?.email || company?.email || undefined,
		address: {
			"@type": "PostalAddress",
			// "Cidadela - Rua da Independência , Praia, ilha de…" → só a rua
			streetAddress: contact?.address?.split(",")[0].trim() || undefined,
			addressLocality: "Praia",
			addressRegion: "Santiago",
			addressCountry: "CV",
		},
		areaServed: { "@type": "Country", name: "Cabo Verde" },
		openingHoursSpecification: {
			"@type": "OpeningHoursSpecification",
			dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
			opens: "08:00",
			closes: "19:00",
		},
		priceRange: prices.length ? `${Math.min(...prices)}-${Math.max(...prices)} CVE` : undefined,
		sameAs: sameAs.length ? sameAs : undefined,
	};
}
