import { useRouter } from "expo-router";
import { ListChecks, ThumbsDown, ThumbsUp } from "lucide-react-native";
import React, { useEffect, useMemo, useState } from "react";
import {
	ActivityIndicator,
	ScrollView,
	Text,
	View,
} from "react-native";

import { getPreferences, saveManyPreferences } from "@/api/preferences";
import { EmptyState } from "@/components/empty-state";
import { TaskPreferenceRow } from "@/components/profile/task-preference-row";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { ScreenHeader } from "@/components/ui/screen-header";
import { BACKGROUND, BLUE, brutalBox, FILLS, INK, OUTLINE } from "@/constants/colors";
import { Preference, PreferenceValue } from "@/constants/types";
import { useHomeStore } from "@/store/home-store";

// El backend trabaja con un score numérico (-1 = like / 0 = neutral / 1 = dislike);
// un score bajo abarata el costo de asignación. El componente de fila usa un valor
// semántico. Convertimos en ambas direcciones.
const scoreToValue = (score: number): PreferenceValue =>
	score < 0 ? "like" : score > 0 ? "dislike" : "neutral";

const valueToScore = (value: PreferenceValue): number =>
	value === "like" ? -1 : value === "dislike" ? 1 : 0;

export default function TaskPreferencesScreen() {
	const router = useRouter();
	const { householdIdSelected } = useHomeStore();

	// Copia original (snapshot) tal como vino del backend.
	const [original, setOriginal] = useState<Preference[]>([]);
	// Copia editable que refleja la UI.
	const [preferences, setPreferences] = useState<Preference[]>([]);

	const [loading, setLoading] = useState(false);
	const [saving, setSaving] = useState(false);
	const [saved, setSaved] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		const fetchPreferences = async () => {
			if (!householdIdSelected) return;
			setLoading(true);
			setError(null);
			try {
				const prefs = await getPreferences(householdIdSelected);
				setOriginal(prefs);
				setPreferences(prefs);
			} catch (err) {
				console.error("Error fetching preferences:", err);
				setError("No se pudieron cargar las preferencias.");
			} finally {
				setLoading(false);
			}
		};

		fetchPreferences();
	}, [householdIdSelected]);

	// Mapa task_id -> score original, para comparar cambios reales de score.
	const originalScores = useMemo(() => {
		const map = new Map<string, number>();
		original.forEach((pref) => map.set(pref.task_id, pref.score));
		return map;
	}, [original]);

	// Solo las preferencias cuyo score difiere del original.
	const dirtyItems = useMemo(
		() =>
			preferences.filter(
				(pref) => pref.score !== originalScores.get(pref.task_id)
			),
		[preferences, originalScores]
	);

	const isDirty = dirtyItems.length > 0;

	// Actualiza únicamente el estado local; no llama al backend.
	const handleChange = (taskId: string, nextValue: PreferenceValue) => {
		const nextScore = valueToScore(nextValue);
		setSaved(false);
		setPreferences((prev) =>
			prev.map((pref) =>
				pref.task_id === taskId ? { ...pref, score: nextScore } : pref
			)
		);
	};

	const handleSave = async () => {
		if (!householdIdSelected || !isDirty || saving) return;
		setSaving(true);
		setError(null);
		try {
			await saveManyPreferences(
				dirtyItems.map((pref) => ({
					task_id: pref.task_id,
					score: pref.score,
				})),
				householdIdSelected
			);
			// Éxito: el estado actual pasa a ser el nuevo snapshot original.
			setOriginal(preferences);
			setSaved(true);
		} catch (err) {
			console.error("Error saving preferences:", err);
			setError("No se pudieron guardar los cambios.");
		} finally {
			setSaving(false);
		}
	};

	return (
		<View className="flex-1" style={{ backgroundColor: BACKGROUND }}>
			{/* ── Header ── */}
			<ScreenHeader title="Preferencias de tareas" onBack={() => router.back()} />

			<ScrollView
				className="flex-1"
				contentContainerClassName="px-5 pb-32 pt-3"
				showsVerticalScrollIndicator={false}
			>
				<View
					className="mb-6 rounded-[28px] p-5"
					style={brutalBox({ bg: FILLS.sun, offset: 4 })}
				>
					<Text className="text-[15px] font-nunito-semibold leading-6 text-ink">
						Estas preferencias ayudan a mejorar la asignación automática de
						tareas.
					</Text>
					<View className="mt-3 flex-row flex-wrap gap-2">
						<LegendChip tone="mint" label="Me gusta">
							<ThumbsUp size={14} color={INK} />
						</LegendChip>
						<LegendChip tone="peach" label="Prefiero evitarla">
							<ThumbsDown size={14} color={INK} />
						</LegendChip>
					</View>
				</View>

				{loading ? (
					<View className="items-center py-16">
						<ActivityIndicator color={BLUE} />
					</View>
				) : preferences.length === 0 ? (
					<EmptyState
						title="Aún no hay tareas en este hogar."
						subtitle="Cuando el hogar tenga tareas, podrás decir cuáles prefieres."
					/>
				) : (
					<View className="gap-3">
						{preferences.map((pref) => (
							<TaskPreferenceRow
								key={pref.task_id}
								task={{
									id: pref.task_id,
									name: pref.task.name,
									icon: ListChecks,
									tint: FILLS.sky,
									iconColor: INK,
									value: scoreToValue(pref.score),
								}}
								value={scoreToValue(pref.score)}
								onChange={(next) => handleChange(pref.task_id, next)}
							/>
						))}
					</View>
				)}

				{error ? <Notice message={error} className="mt-4" /> : null}

				{saved && !isDirty ? (
					<Notice tone="success" message="Cambios guardados" className="mt-4" />
				) : null}
			</ScrollView>

			{/* ── Botón Guardar: visible solo cuando hay cambios pendientes ── */}
			{isDirty ? (
				<View
					className="absolute inset-x-0 bottom-0 px-5 pb-8 pt-3"
					style={{ backgroundColor: BACKGROUND }}
				>
					<Button
						label="Guardar cambios"
						onPress={handleSave}
						loading={saving}
					/>
				</View>
			) : null}
		</View>
	);
}

function LegendChip({
	tone,
	label,
	children,
}: {
	tone: "mint" | "peach";
	label: string;
	children: React.ReactNode;
}) {
	return (
		<View
			className="flex-row items-center gap-1.5 rounded-lg px-2.5 py-1"
			style={{ backgroundColor: tone === "mint" ? FILLS.mint : FILLS.peach, borderWidth: 2, borderColor: OUTLINE }}
		>
			{children}
			<Text className="text-[13px] font-nunito-black text-ink">
				{label}
			</Text>
		</View>
	);
}
