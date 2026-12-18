import { Check, Pencil } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import Toast from "react-native-toast-message";

import { updatePetName } from "@/api/virtual-pet";
import { Mascot, type MascotMood } from "@/components/mascot/mascot";
import { Pressable } from "@/components/ui/pressable";
import { BLUE, brutalBox, FILLS, hardShadow, OUTLINE, PLACEHOLDER, pressedShift, SURFACE, TONES } from "@/constants/colors";

type PetDisplayProps = {
	points: number; // puntos del hogar
	hasCompletionsToday: boolean; // true si hay al menos 1 tarea completada hoy
	petName: string; // nombre actual de la mascota
	homeId: string; // PK de la mascota (= ID del hogar)
	onNameSaved?: (name: string) => void; // notifica al padre del nuevo nombre
};

// Etapas de crecimiento según los puntos del hogar. `max` es exclusivo: la etapa
// adulta no tiene techo (Infinity).
const STAGES = [
	{ key: "baby", label: "Bebé", min: 0, max: 500 },
	{ key: "teen", label: "Joven", min: 500, max: 1500 },
	{ key: "adult", label: "Adulto", min: 1500, max: Infinity },
] as const;

// La duración de cada cuadro del ciclo "feliz".
const FRAME_DELAYS = { flickering: 1000, greeting: 3000 } as const;

const FRAME_TO_MOOD: Record<"flickering" | "greeting", MascotMood> = {
	flickering: "idle",
	greeting: "greeting",
};

const tone = TONES.lilac;

export function PetDisplay({
	points,
	hasCompletionsToday,
	petName,
	homeId,
	onNameSaved,
}: PetDisplayProps) {
	const reduceMotion = useReducedMotion();
	const [frame, setFrame] = useState<"flickering" | "greeting">("flickering");
	const [editingName, setEditingName] = useState(petName);
	const [savingName, setSavingName] = useState(false);
	const [nameFocused, setNameFocused] = useState(false);

	useEffect(() => {
		if (!hasCompletionsToday) return; // triste: sin ciclo de animación
		if (reduceMotion) return; // movimiento reducido: sin alternar cuadros
		const timer = setTimeout(() => {
			setFrame((prev) => (prev === "flickering" ? "greeting" : "flickering"));
		}, FRAME_DELAYS[frame]);
		return () => clearTimeout(timer);
	}, [frame, hasCompletionsToday, reduceMotion]);

	// Re-sincroniza el campo editable cuando el padre trae un nombre nuevo
	// (carga inicial o refetch al enfocar la vista).
	useEffect(() => {
		setEditingName(petName);
	}, [petName]);

	const trimmedName = editingName.trim();
	const canSaveName =
		trimmedName.length > 0 && trimmedName !== petName && !savingName;

	const handleSaveName = async () => {
		if (!canSaveName) return;
		setSavingName(true);
		try {
			await updatePetName(homeId, trimmedName);
			onNameSaved?.(trimmedName);
			Toast.show({ type: "success", text1: "Nombre actualizado" });
		} catch (err: any) {
			Toast.show({
				type: "error",
				text1: err?.response?.data?.message ?? "No se pudo actualizar el nombre",
			});
		} finally {
			setSavingName(false);
		}
	};

	const stageIndex = points >= 1500 ? 2 : points >= 500 ? 1 : 0;
	const stage = STAGES[stageIndex];
	const mood: MascotMood = !hasCompletionsToday
		? "sad"
		: reduceMotion
			? "greeting"
			: FRAME_TO_MOOD[frame];

	const isMaxStage = stageIndex === STAGES.length - 1;
	// Progreso (0–1) dentro de la etapa actual; la etapa adulta siempre va al tope.
	const progress = isMaxStage
		? 1
		: (points - stage.min) / (stage.max - stage.min);
	const pointsToNext = isMaxStage ? 0 : stage.max - points;
	const progressPct = Math.max(0, Math.min(100, Math.round(progress * 100)));

	return (
		<View
			className="rounded-[28px] p-5"
			style={brutalBox({ bg: tone.wash, offset: 5 })}
		>
			{/* ── Nombre editable ── */}
			<View className="flex-row items-center gap-2">
				<View
					className="min-h-[44px] flex-1 flex-row items-center rounded-2xl px-3"
					style={{
						backgroundColor: nameFocused ? SURFACE : "transparent",
						borderWidth: 2,
						borderColor: nameFocused ? OUTLINE : "transparent",
					}}
				>
					<TextInput
						value={editingName}
						onChangeText={setEditingName}
						onFocus={() => setNameFocused(true)}
						onBlur={() => setNameFocused(false)}
						returnKeyType="done"
						placeholder="Mascota"
						placeholderTextColor={PLACEHOLDER}
						maxLength={20}
						accessibilityLabel="Nombre de la mascota"
						className="flex-1 py-2 text-xl font-nunito-black text-ink"
					/>
					{!canSaveName && !nameFocused ? (
						<Pencil size={16} color={tone.ink} strokeWidth={2.5} />
					) : null}
				</View>
				{canSaveName ? (
					<Pressable
						onPress={handleSaveName}
						hitSlop={6}
						accessibilityRole="button"
						accessibilityLabel="Guardar nombre de la mascota"
						className="h-11 w-11 items-center justify-center rounded-2xl"
						style={({ pressed }) => [brutalBox({ bg: BLUE, offset: 3 }), pressedShift(pressed, 3)]}
					>
						<Check size={20} color="#FFFFFF" strokeWidth={3} />
					</Pressable>
				) : null}
			</View>

			{/* ── Mascota + mensaje ── */}
			<View className="mt-2 flex-row items-center gap-3">
				<View
					className="rounded-3xl"
					style={brutalBox({ bg: SURFACE, offset: 0 })}
				>
				<Mascot
					stage={stage.key}
					mood={mood}
					size={120}
					accessibilityLabel={`Mascota del hogar, etapa ${stage.label}${
						hasCompletionsToday ? ", contenta" : ", triste"
					}`}
				/>
				</View>
				<View className="flex-1">
					<View
						className="self-start rounded-lg px-3 py-1"
						style={[
							brutalBox({ bg: FILLS.lilac, offset: 0 }),
							hardShadow(2),
							{ transform: [{ rotate: "-3deg" }] },
						]}
					>
						<Text
							className="text-sm font-nunito-black text-ink"
						>
							{stage.label}
						</Text>
					</View>
					<Text className="mt-2 text-[15px] font-nunito-semibold leading-5 text-ink-soft">
						{hasCompletionsToday
							? "¡Está feliz! Hoy ya avanzaron en casa."
							: "Te extraña. Completen una tarea para animarlo."}
					</Text>
				</View>
			</View>

			{/* ── Progreso de etapa ── */}
			<View className="mt-4">
				<View
					className="h-4 w-full overflow-hidden rounded-full"
					style={{ backgroundColor: SURFACE, borderWidth: 2, borderColor: OUTLINE }}
					accessibilityRole="progressbar"
					accessibilityLabel={`Progreso hacia la siguiente etapa: ${progressPct}%`}
					accessibilityValue={{ min: 0, max: 100, now: progressPct }}
				>
					<View
						className="h-full"
						style={{
							width: `${progressPct}%`,
							backgroundColor: FILLS.lilac,
							borderRightWidth: progressPct > 0 && progressPct < 100 ? 2 : 0,
							borderColor: OUTLINE,
						}}
					/>
				</View>
				<View className="mt-2 flex-row items-center justify-between">
					<Text className="text-[13px] font-nunito-semibold text-ink-soft">
						{isMaxStage
							? "Nivel máximo"
							: `${pointsToNext} pts para ${STAGES[stageIndex + 1].label}`}
					</Text>
					<Text className="text-[13px] font-nunito-semibold text-ink-soft">
						{points} pts
					</Text>
				</View>
			</View>
		</View>
	);
}
