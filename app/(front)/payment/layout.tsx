import { NOINDEX } from "@/lib/seo/metadata";

export const metadata = NOINDEX;

export default function Layout({ children }: { children: React.ReactNode }) {
	return children;
}
