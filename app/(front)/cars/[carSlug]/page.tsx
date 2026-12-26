import { SITE_URL, localizePath } from "@/i18n/paths";
import { vehicleTermMessage } from "@/lib/i18n/vehicleTerms";
import JsonLd from "@/lib/seo/JsonLd";
import { BUSINESS_ID } from "@/lib/seo/business";
import { pageMetadata } from "@/lib/seo/metadata";
import { canonicalVehicle, fetchVehicles } from "@/lib/seo/vehicles";
import PageHeader from "@/app/ui/front/PageHeader";
import VehicleSingle from "@/app/ui/front/veiculos/single/singlecar";
import { Vehicle } from "@/lib/api/types";
import { API_BASE_URL, SERVER_API_BASE_URL } from "@/lib/api/endpoints";
import { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

// "missing" = a API disse que não existe (404); null = a API falhou.
async function getVehicle(slug: string): Promise<Vehicle | "missing" | null> {
	try {
		const res = await fetch(`${SERVER_API_BASE_URL}/public/vehicles/${encodeURIComponent(slug)}`, { cache: "no-store" });
		if (res.status === 404) return "missing";
		return res.ok ? await res.json() : null;
	} catch (error) {
		console.error("Error fetching vehicle details:", error);
		return null;
	}
}

const vehicleName = (v: Vehicle) => [v.make, v.model, v.year].filter(Boolean).join(" ");
const vehicleImage = (v: Vehicle) => {
	const url = v.images?.[0]?.url;
	return url?.startsWith("/uploads") ? `${API_BASE_URL}${url}` : url;
};

export async function generateMetadata({ params }: { params: Promise<{ carSlug: string }> }): Promise<Metadata> {
	const { carSlug } = await params;
	const [t, terms, vehicle] = await Promise.all([getTranslations("carPage"), getTranslations("vehicleTerms"), getVehicle(carSlug)]);
	if (vehicle === "missing") notFound();
	if (!vehicle) return { title: t("vehicle") };

	// Ano, combustível e caixa no título: há várias viaturas do mesmo modelo.
	const specs = [vehicle.fuelType, vehicle.gearbox]
		.map(vehicleTermMessage)
		.filter((key): key is string => !!key && terms.has(key))
		.map((key) => terms(key).toLowerCase());
	const name = vehicleName(vehicle) + (specs.length ? ` (${specs.join(", ")})` : "");
	const vars = { name, price: String(vehicle.pricePerDay ?? "") };
	const canonical = canonicalVehicle(vehicle, (await fetchVehicles(100, 3600)) ?? []);
	return pageMetadata({
		title: t("metaTitle", vars),
		description: t("metaDescription", vars),
		image: vehicleImage(vehicle),
		canonicalPath: `/cars/${canonical.slug ?? canonical.id}`,
	});
}

export default async function CarSlug({ params }: { params: Promise<{ carSlug: string }> }) {
	const { carSlug } = await params;
	const t = await getTranslations("carPage");
	const found = await getVehicle(carSlug);
	if (found === "missing") notFound();
	const vehicle = found;

	// O backend ainda aceita o id numérico antigo (/cars/32) por compatibilidade
	// com links já partilhados/indexados — mas a URL canónica passa a ser
	// sempre o slug (/cars/dacia-spring-2023). Redirect permanente (308) para
	// consolidar o SEO num único endereço por viatura.
	if (vehicle && vehicle.slug && carSlug !== vehicle.slug) {
		permanentRedirect(localizePath(`/cars/${vehicle.slug}`, await getLocale()));
	}

	return (
		<div>
			<PageHeader titulo={vehicle ? `${vehicle.make} ${vehicle.model}` : t("notFound")} descricao={t("headerDesc")} />

			{vehicle && (
				<JsonLd
					data={{
						"@context": "https://schema.org/",
						"@type": "Product",
						name: vehicleName(vehicle),
						brand: { "@type": "Brand", name: vehicle.make },
						image: vehicleImage(vehicle),
						description: t("ldDescription", { name: vehicleName(vehicle) }),
						offers: {
							"@type": "Offer",
							url: `${SITE_URL}${localizePath(`/cars/${vehicle.slug ?? vehicle.id}`, await getLocale())}`,
							price: vehicle.pricePerDay,
							priceCurrency: "CVE",
							availability: "https://schema.org/InStock",
							seller: { "@id": BUSINESS_ID },
						},
					}}
				/>
			)}

			{vehicle ? (
				<VehicleSingle vehicle={vehicle} />
			) : (
				<div className="container py-20 text-center text-muted-foreground">
					{t("notFoundText")}
				</div>
			)}
		</div>
	);
}
