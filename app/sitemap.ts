import { MetadataRoute } from 'next';
import { SERVER_API_BASE_URL, endpoints } from '@/lib/api/endpoints';

// Regenerado de hora a hora (ISR). Com cache: 'no-store' o Next tentava gerá-lo
// estático no build, a chamada falhava e o sitemap ficava sempre só com as
// páginas fixas (sem viaturas, posts nem páginas legais).
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    // Com www: o domínio sem www redireciona para este.
    const baseUrl = 'https://www.rentacarverde.cv';

    try {
        // Fetch all vehicles
        const vehiclesReq = await fetch(`${SERVER_API_BASE_URL}${endpoints.vehicles.list(100)}`, { next: { revalidate: 3600 } });
        const vehicles = await vehiclesReq.json();

        // Fetch all posts
        const postsReq = await fetch(`${SERVER_API_BASE_URL}${endpoints.posts.list}`, { next: { revalidate: 3600 } });
        const posts = await postsReq.json();

        // Map vehicles to sitemap entries
        const vehicleUrls = Array.isArray(vehicles) ? vehicles.map((car: { id: number; slug?: string }) => ({
            url: `${baseUrl}/cars/${car.slug ?? car.id}`,
            lastModified: new Date(),
            changeFrequency: 'weekly' as const,
            priority: 0.8,
        })) : [];

        // Map posts to sitemap entries
        const postUrls = Array.isArray(posts) ? posts.map((post: { slug: string }) => ({
            url: `${baseUrl}/posts/${post.slug}`,
            lastModified: new Date(),
            changeFrequency: 'monthly' as const,
            priority: 0.6,
        })) : [];

        // Static routes
        const routes = ['', '/cars', '/about', '/contact', '/posts', '/gallery', '/condicoes-gerais', '/politica-cancelamento', '/politica-privacidade', '/eliminar-conta'].map((route) => ({
            url: `${baseUrl}${route}`,
            lastModified: new Date(),
            changeFrequency: 'daily' as const,
            priority: route === '' ? 1 : 0.9,
        }));

        return [...routes, ...vehicleUrls, ...postUrls];
    } catch (e) {
        console.error("Error generating sitemap:", e);
        // Fallback to static routes
        return [
            '', '/cars', '/about', '/contact', '/posts', '/gallery', '/condicoes-gerais', '/politica-cancelamento', '/politica-privacidade', '/eliminar-conta'
        ].map((route) => ({
            url: `${baseUrl}${route}`,
            lastModified: new Date(),
            changeFrequency: 'daily' as const,
            priority: route === '' ? 1 : 0.9,
        }));
    }
}
