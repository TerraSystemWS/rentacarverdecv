import { staticPageMetadata } from "@/lib/seo/metadata";

// A página é um client component e não pode exportar metadados; ficam aqui.
export const generateMetadata = () => staticPageMetadata("gallery");

export default function Layout({ children }: { children: React.ReactNode }) {
	return children;
}
