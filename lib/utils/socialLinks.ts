// Links das redes sociais (Definições → Redes Sociais). Só conta o que é um
// endereço a sério: um campo vazio ou com texto solto não aparece no site.

export const SOCIALS = [
	{ key: "facebookUrl", name: "Facebook", icon: "fa-facebook" },
	{ key: "instagramUrl", name: "Instagram", icon: "fa-instagram" },
	{ key: "twitterUrl", name: "Twitter / X", icon: "fa-twitter" },
	{ key: "whatsappUrl", name: "WhatsApp", icon: "fa-whatsapp" },
] as const;

export type SocialKey = (typeof SOCIALS)[number]["key"];
type Values = Partial<Record<SocialKey, string | null>>;

/** Endereço pronto a usar, ou "" se não for válido. No WhatsApp aceita também só o número. */
export function socialUrl(key: SocialKey, value?: string | null): string {
	const v = (value ?? "").trim();
	if (!v) return "";
	if (key === "whatsappUrl" && /^(\+|00)?[\d\s().-]+$/.test(v)) {
		const digits = v.replace(/\D/g, "").replace(/^00/, "");
		if (digits.length === 7) return `https://wa.me/238${digits}`; // número de Cabo Verde sem indicativo
		return digits.length >= 10 && digits.length <= 15 ? `https://wa.me/${digits}` : "";
	}
	try {
		const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
		return u.protocol.startsWith("http") && /\.[a-z]{2,}$/i.test(u.hostname) ? u.href : "";
	} catch {
		return "";
	}
}

/** Os mesmos dados com os links limpos (inválidos ficam vazios). */
export function cleanSocials<T extends Values>(data: T): T {
	return { ...data, ...Object.fromEntries(SOCIALS.map(({ key }) => [key, socialUrl(key, data[key])])) };
}

export const hasSocials = (data?: Values | null): boolean => !!data && SOCIALS.some(({ key }) => socialUrl(key, data[key]));
