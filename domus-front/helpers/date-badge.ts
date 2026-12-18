// "YYYY-MM-DD" en hora local.
export function toDateKey(date: Date): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

// Etiqueta corta y humana para una fecha límite: Atrasada, Hoy, Mañana o "12 dic".
export function buildDateBadge(
	key: string,
	todayKey: string,
	tomorrowKey: string,
): string {
	if (!key) return "Sin fecha";
	if (key < todayKey) return "Atrasada";
	if (key === todayKey) return "Hoy";
	if (key === tomorrowKey) return "Mañana";
	return new Date(`${key}T00:00:00`).toLocaleDateString("es-MX", {
		day: "numeric",
		month: "short",
	});
}
