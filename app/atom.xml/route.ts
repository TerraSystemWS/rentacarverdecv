import { API_BASE_URL, SERVER_API_BASE_URL, endpoints } from "@/lib/api/endpoints";
import { Post } from "@/lib/api/types";
import { SITE_URL } from "@/i18n/paths";
import { textToHtml } from "@/lib/utils/legacyText";

// Feed Atom das novidades (PT), para leitores de RSS e crawlers.
// A rota é dinâmica e só o pedido à API fica em cache (1 h): se a API falhar
// responde 503, em vez de guardar um feed vazio como se não houvesse posts.
export const dynamic = "force-dynamic";

const FEED_URL = `${SITE_URL}/atom.xml`;
const AUTHOR = "Rent a Car Verde";

/** Texto seguro em XML: tira os caracteres de controlo proibidos e escapa o resto. */
const esc = (text: string) =>
	text
		.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");

/** A API devolve datas em UTC sem o indicar ("2026-11-26T10:07:26.945654"). */
function isoDate(value?: string | null): string | null {
	if (!value) return null;
	const date = new Date(/(?:Z|[+-]\d\d:?\d\d)$/.test(value) ? value : `${value}Z`);
	return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function entry(post: Post, published: string, updated: string): string {
	const url = `${SITE_URL}/posts/${encodeURIComponent(post.slug)}`;
	const image = post.imageUrl?.startsWith("/uploads") ? `${API_BASE_URL}${post.imageUrl}` : post.imageUrl;
	const title = post.title.trim();
	const html = (image ? `<p><img src="${esc(image)}" alt="${esc(title)}"></p>` : "") + textToHtml(post.content ?? "");
	return `	<entry>
		<id>tag:rentacarverde.cv,2026:post-${post.id}</id>
		<title>${esc(title)}</title>
		<link rel="alternate" type="text/html" href="${esc(url)}"/>
		<published>${published}</published>
		<updated>${updated}</updated>
		<author><name>${esc(post.author?.trim() || AUTHOR)}</name></author>
${post.summary?.trim() ? `		<summary>${esc(post.summary.trim())}</summary>\n` : ""}		<content type="html">${esc(html)}</content>
	</entry>`;
}

export async function GET() {
	let posts: Post[];
	try {
		const res = await fetch(`${SERVER_API_BASE_URL}${endpoints.posts.list}`, { next: { revalidate: 3600 } });
		if (!res.ok) throw new Error(`API ${res.status}`);
		posts = await res.json();
	} catch (e) {
		console.error("Error generating atom.xml:", e);
		return new Response("Feed temporariamente indisponível", { status: 503, headers: { "Retry-After": "300" } });
	}

	const items = posts
		.flatMap((post) => {
			const published = isoDate(post.createdAt);
			return published ? [{ post, published, updated: isoDate(post.updatedAt) ?? published }] : [];
		})
		.sort((a, b) => b.published.localeCompare(a.published));
	const updated = items.reduce((max, i) => (i.updated > max ? i.updated : max), "2026-01-01T00:00:00.000Z");

	const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="pt">
	<id>${SITE_URL}/</id>
	<title>${AUTHOR}: Novidades</title>
	<subtitle>Novidades da Rent a Car Verde, aluguer de viaturas em Cabo Verde.</subtitle>
	<link rel="self" type="application/atom+xml" href="${FEED_URL}"/>
	<link rel="alternate" type="text/html" href="${SITE_URL}/posts"/>
	<updated>${updated}</updated>
	<author><name>${AUTHOR}</name></author>
	<icon>${SITE_URL}/favicon.ico</icon>
${items.map((i) => entry(i.post, i.published, i.updated)).join("\n")}
</feed>
`;
	return new Response(xml, {
		headers: {
			"Content-Type": "application/atom+xml; charset=utf-8",
			"Cache-Control": "public, max-age=0, s-maxage=600, stale-while-revalidate=3600",
		},
	});
}
