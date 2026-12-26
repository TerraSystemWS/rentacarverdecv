/** A API devolve datas em UTC sem o indicar ("2026-11-26T10:07:26.945654"). */
export function isoDate(value?: string | null): string | null {
	if (!value) return null;
	const date = new Date(/(?:Z|[+-]\d\d:?\d\d)$/.test(value) ? value : `${value}Z`);
	return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
