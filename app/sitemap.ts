import type { MetadataRoute } from "next";
import { SERVER_API_BASE_URL, endpoints } from "@/lib/api/endpoints";
import type { Post, Vehicle } from "@/lib/api/types";
import { isoDate } from "@/lib/seo/dates";
import { canonicalVehicle } from "@/lib/seo/vehicles";
import { locales } from "@/i18n/config";
import { STATIC_PATHS, pageAlternates } from "@/i18n/paths";

// Regenerado de hora a hora (ISR). Com cache: 'no-store' o Next tentava gerá-lo
// estático no build, a chamada falhava e o sitemap ficava sempre só com as
// páginas fixas (sem viaturas, posts nem páginas legais).
export const revalidate = 3600;

type Entry = MetadataRoute.Sitemap[number];

/**
 * Uma entrada por língua, cada uma a indicar as outras (hreflang). lastmod só
 * onde há data real (novidades): inventada, o Google deixa de confiar nela.
 */
function entries(path: string, changeFrequency: Entry["changeFrequency"], priority: number, lastModified?: string): Entry[] {
	return locales.map((locale) => {
		const { canonical, languages } = pageAlternates(path, locale);
		return { url: canonical, ...(lastModified && { lastModified }), changeFrequency, priority, alternates: { languages } };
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
		list<Vehicle>(endpoints.vehicles.list(100)),
		list<Post>(endpoints.posts.list),
	]);
	const modified = (post: Post) => isoDate(post.updatedAt) ?? isoDate(post.createdAt) ?? undefined;
	const lastPost = posts.map((p) => modified(p) ?? "").sort().pop() || undefined;
	return [
		...STATIC_PATHS.flatMap((p) => entries(p, "daily", p === "/" ? 1 : 0.9, p === "/posts" ? lastPost : undefined)),
		// Viaturas iguais: só a que tem o canonical (ver lib/seo/vehicles.ts)
		...vehicles
			.filter((car) => canonicalVehicle(car, vehicles).id === car.id)
			.flatMap((car) => entries(`/cars/${car.slug ?? car.id}`, "weekly", 0.8)),
		...posts.flatMap((post) => entries(`/posts/${post.slug}`, "monthly", 0.6, modified(post))),
	];
}
