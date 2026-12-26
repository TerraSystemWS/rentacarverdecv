import type { Metadata } from "next";
import { headers } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import { PATH_HEADER, SITE_URL, pageAlternates } from "@/i18n/paths";

const OG_IMAGE = { url: "/og-image.png", width: 1200, height: 630, alt: "Rent a Car Verde" };

type PageSeo = {
	title: string;
	description: string;
	/** Imagem de partilha; sem ela fica a imagem geral do site. */
	image?: string | null;
	/** Caminho canónico (sem língua), quando não é o da própria página. */
	canonicalPath?: string;
	article?: { publishedTime?: string; modifiedTime?: string };
};

/**
 * Metadados de uma página pública. O openGraph vai completo porque o Next o
 * substitui por inteiro (não junta com o do layout).
 */
export async function pageMetadata({ title, description, image, canonicalPath, article }: PageSeo): Promise<Metadata> {
	const [t, locale, head] = await Promise.all([getTranslations("meta"), getLocale(), headers()]);
	const path = canonicalPath ?? head.get(PATH_HEADER);
	const alternates = path ? pageAlternates(path, locale) : undefined;
	const base = {
		title: `${title} | Rent a Car Verde`,
		description,
		url: alternates?.canonical ?? SITE_URL,
		siteName: "Rent a Car Verde",
		images: image ? [{ url: image, alt: title }] : [OG_IMAGE],
		locale: t("ogLocale"),
	};
	return {
		title,
		description,
		...(alternates && { alternates }),
		openGraph: article ? { ...base, type: "article", ...article } : { ...base, type: "website" },
		twitter: { card: "summary_large_image", title: base.title, description, images: [image || OG_IMAGE.url] },
	};
}

/** Páginas fixas: textos em messages/*.json → "seo". */
export async function staticPageMetadata(page: "cars" | "about" | "contact" | "posts" | "gallery" | "drivers"): Promise<Metadata> {
	const t = await getTranslations("seo");
	return pageMetadata({ title: t(`${page}.title`), description: t(`${page}.description`) });
}

/** Páginas pessoais ou de links de email: fora do Google. */
export const NOINDEX: Metadata = { robots: { index: false, follow: true } };

/** Texto simples, sem HTML, cortado numa palavra inteira. */
export function excerpt(html: string, max = 160): string {
	const text = html
		.replace(/<[^>]+>/g, " ")
		.replace(/&nbsp;/g, " ")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&quot;/g, '"')
		.replace(/&amp;/g, "&")
		.replace(/\s+/g, " ")
		.trim();
	return text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}
