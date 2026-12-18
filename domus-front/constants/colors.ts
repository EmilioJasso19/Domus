// ── Paleta de marca Domus (no sustituir) ─────────────────────────────────────
export const BACKGROUND = "#FAFAF8";
export const BLUE = "#3A63FA";
export const GREEN = "#86E29A";
export const GREEN_PRESSED = "#6FD389";
export const ERROR = "#DC2626";
export const SUCCESS = "#1A7330";

// ── Tinta (texto) ────────────────────────────────────────────────────────────
// Tonos ligeramente cálidos en lugar de gris puro. Todos cumplen WCAG AA sobre
// BACKGROUND, blanco y los "wash" de abajo (INK_SOFT incluido).
export const INK = "#1E2235";
export const INK_SOFT = "#4B5165";
export const INK_MUTED = "#6B7080"; // solo sobre blanco/BACKGROUND
export const PLACEHOLDER = "#9AA0AE";
export const LINE = "#ECEAE4"; // bordes suaves, tono cálido
export const SURFACE = "#FFFFFF";

// Azul más profundo para texto sobre fondos azulados (contraste ≥ 4.5:1).
export const BLUE_INK = "#2A4BD8";
export const BLUE_PRESSED = "#2F55E6";

// ── Bloques de color suaves ──────────────────────────────────────────────────
// Complementan la marca para distinguir secciones y estados. `wash` es el
// fondo del bloque; `ink` el color de texto/ícono legible sobre ese fondo.
export const TONES = {
	blue: { wash: "#EDF1FF", soft: "#DCE4FF", ink: BLUE_INK },
	mint: { wash: "#E6F6EA", soft: "#CDEFD6", ink: SUCCESS },
	sun: { wash: "#FFF4D9", soft: "#FFE7A8", ink: "#8A5A00" },
	peach: { wash: "#FFEBE3", soft: "#FFD4C3", ink: "#B4401F" },
	lilac: { wash: "#F0ECFF", soft: "#DDD4FF", ink: "#5B3FC4" },
} as const;

export type Tone = keyof typeof TONES;

// Color estable por integrante (índice en la lista de miembros del hogar), para
// que la misma persona tenga el mismo color en Tareas, Familia y Detalle.
const MEMBER_TONES: Tone[] = ["blue", "peach", "mint", "sun", "lilac"];

export function memberTone(index: number) {
	const safe = Number.isFinite(index) && index >= 0 ? index : 0;
	return TONES[MEMBER_TONES[safe % MEMBER_TONES.length]];
}

// ── Rellenos de acento (neobrutalismo suave) ─────────────────────────────────
// Colores planos y saturados para mosaicos de íconos, chips activos, pestañas
// de sección y sombras de color. Sobre todos ellos el texto va en INK (≥ 7:1).
export const FILLS = {
	sun: "#FFD25A",
	mint: GREEN,
	peach: "#FF9F80",
	lilac: "#B9A7FF",
	sky: "#A9BEFF",
} as const;

export type Fill = keyof typeof FILLS;

// Relleno saturado equivalente a cada tono suave.
export const TONE_FILL: Record<Tone, string> = {
	blue: FILLS.sky,
	mint: FILLS.mint,
	sun: FILLS.sun,
	peach: FILLS.peach,
	lilac: FILLS.lilac,
};

// Selección (chips, segmentos, días): amarillo. Azul queda para acciones.
export const SELECTED = FILLS.sun;

// Contorno atenuado para estados deshabilitados / completados (≥ 3:1 sobre crema).
export const MUTED_OUTLINE = "#8E8B84";

// ── Contorno y sombra dura ───────────────────────────────────────────────────
// Lenguaje neobrutalista: contorno de tinta + sombra sólida desplazada, sin
// desenfoque. Siempre vía style={{}} (AGENTS.md: nada de shadow-* en NativeWind).
// `boxShadow` funciona en iOS y Android con la Nueva Arquitectura (activa).
export const OUTLINE = INK;
export const OUTLINE_WIDTH = 2;

export function hardShadow(offset = 4, color: string = INK) {
	if (offset <= 0) return { boxShadow: "none" } as const;
	return { boxShadow: `${offset}px ${offset}px 0px 0px ${color}` } as const;
}

type BoxOptions = {
	bg?: string;
	/** Desplazamiento de la sombra dura en px (0 = sin sombra). */
	offset?: number;
	shadowColor?: string;
	borderColor?: string;
};

// Caja contorneada con sombra dura. Combinar con className para radio/padding.
export function brutalBox({
	bg = SURFACE,
	offset = 4,
	shadowColor = INK,
	borderColor = OUTLINE,
}: BoxOptions = {}) {
	return {
		backgroundColor: bg,
		borderWidth: OUTLINE_WIDTH,
		borderColor,
		...hardShadow(offset, shadowColor),
	};
}

// Estado presionado: el elemento "se hunde" en su sombra (se desplaza y la
// sombra se encoge). Es un cambio de estado instantáneo, no una animación, así
// que no afecta a "Reducir movimiento". Ponerlo DESPUÉS de brutalBox en el style.
export function pressedShift(pressed: boolean, offset = 4, shadowColor: string = INK) {
	if (!pressed || offset <= 0) return {};
	const shift = Math.max(1, offset - 1);
	return {
		transform: [{ translateX: shift }, { translateY: shift }],
		...hardShadow(offset - shift, shadowColor),
	};
}

export const BACKDROP = "rgba(30,34,53,0.42)";
