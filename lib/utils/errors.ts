/** Mensagem de um erro apanhado num catch ("" se não tiver nenhuma). */
export function errorMessage(e: unknown): string {
	if (typeof e === "object" && e !== null && "message" in e && typeof e.message === "string") return e.message;
	return "";
}
