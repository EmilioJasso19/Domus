import { AccessibilityInfo, LayoutAnimation } from "react-native";

// Estado global de "Reducir movimiento" del sistema. Se lee una vez al cargar y
// se mantiene al día con el listener, para poder consultarlo de forma síncrona
// desde handlers (LayoutAnimation se configura justo antes del setState).
let reduceMotionEnabled = false;

AccessibilityInfo.isReduceMotionEnabled()
	.then((value) => {
		reduceMotionEnabled = value;
	})
	.catch(() => {});

AccessibilityInfo.addEventListener("reduceMotionChanged", (value) => {
	reduceMotionEnabled = value;
});

export function isReduceMotionEnabled() {
	return reduceMotionEnabled;
}

// Transición breve para expandir/colapsar secciones. No anima si el usuario
// pidió reducir el movimiento.
export function animateNextLayout() {
	if (reduceMotionEnabled) return;
	LayoutAnimation.configureNext(
		LayoutAnimation.create(220, "easeInEaseOut", "opacity"),
	);
}
