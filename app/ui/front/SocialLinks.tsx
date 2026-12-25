import { SOCIALS, socialUrl } from "@/lib/utils/socialLinks";
import type { CompanyProfile } from "@/lib/api/types";

/** Ícones das redes sociais que estão preenchidas no painel (rodapé e contacto). */
export default function SocialLinks({ company }: { company: CompanyProfile | null }) {
	return (
		<>
			{SOCIALS.map(({ key, name, icon }) => {
				const url = socialUrl(key, company?.[key]);
				return url ? (
					<a key={key} href={url} target="_blank" rel="noopener noreferrer" aria-label={name}>
						<i className={`fa ${icon}`} aria-hidden="true"></i>
					</a>
				) : null;
			})}
		</>
	);
}
