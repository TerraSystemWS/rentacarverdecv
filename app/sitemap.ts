import type { MetadataRoute } from "next";
import { SERVER_API_BASE_URL, endpoints } from "@/lib/api/endpoints";
import { locales } from "@/i18n/config";
import { STATIC_PATHS, pageAlternates } from "@/i18n/paths";

// Regenerado de hora a hora (ISR). Com cache: 'no-store' o Next tentava gerá-lo
// estático no build, a chamada falhava e o sitemap ficava sempre só com as
// páginas fixas (sem viaturas, posts nem páginas legais).
export const revalidate = 3600;

type Entry = MetadataRoute.Sitemap[number];

/** Uma entrada por língua, cada uma a indicar as outras (hreflang). */
function entries(path: string, changeFrequency: Entry["changeFrequency"], priority: number): Entry[] {
	return locales.map((locale) => {
		const { canonical, languages } = pageAlternates(path, locale);
		return { url: canonical, lastModified: new Date(), changeFrequency, priority, alternates: { languages } };
	});
}

async function list<T>(path: string): Promise<T[]> {
	try {
		const res = await fetch(`${SERVER_API_BASE_URL}${path}`, { next: { revalidate: 3600 } });
		const data = res.ok ? await res.json() : [];
		return Array.isArray(data) ? data : [];
	} catch (e) {
		console.error("Error generating sitemap:", e);
		return [];
	}
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const [vehicles, posts] = await Promise.all([
		list<{ id: number; slug?: string }>(endpoints.vehicles.list(100)),
		list<{ slug: string }>(endpoints.posts.list),
	]);
	return [
		...STATIC_PATHS.flatMap((p) => entries(p, "daily", p === "/" ? 1 : 0.9)),
		...vehicles.flatMap((car) => entries(`/cars/${car.slug ?? car.id}`, "weekly", 0.8)),
		...posts.flatMap((post) => entries(`/posts/${post.slug}`, "monthly", 0.6)),
	];
}
