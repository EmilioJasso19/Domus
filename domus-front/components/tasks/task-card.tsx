import * as Haptics from "expo-haptics";
import { Check, Repeat } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withSequence,
	withSpring,
	withTiming,
} from "react-native-reanimated";

import type { TaskFrequency } from "@/api/tasks";
import { Avatar } from "@/components/ui/avatar";
import {
	BLUE,
	brutalBox,
	FILLS,
	INK,
	INK_SOFT,
	MUTED_OUTLINE,
	OUTLINE,
	SURFACE,
} from "@/constants/colors";

const FREQUENCY_LABELS: Record<TaskFrequency, string> = {
	once: "Una vez",
	daily: "Diario",
	weekly: "Semanal",
	monthly: "Mensual",
};

export type TaskCardModel = {
	id: string;
	name: string;
	frequency: TaskFrequency;
	isCompleted: boolean;
	responsibleName?: string | null;
	responsibleInitials?: string | null;
	responsibleColorIndex?: number;
	dateBadge: string;
};

type TaskCardProps = {
	task: TaskCardModel;
	onToggle: (id: string) => void;
	onPress?: (id: string) => void;
};

// Relleno de la etiqueta de fecha según su urgencia (el texto no cambia).
function badgeFill(task: TaskCardModel): string {
	if (task.isCompleted) return FILLS.mint;
	switch (task.dateBadge) {
		case "Atrasada":
			return FILLS.peach;
		case "Hoy":
			return FILLS.sun;
		case "Mañana":
			return FILLS.sky;
		default:
			return SURFACE;
	}
}

export function TaskCard({ task, onToggle, onPress }: TaskCardProps) {
	const badgeBg = badgeFill(task);
	const reduceMotion = useReducedMotion();

	// Pequeño "pop" del check al completar. Se omite con "Reducir movimiento".
	const scale = useSharedValue(1);
	const wasCompleted = useRef(task.isCompleted);
	useEffect(() => {
		if (task.isCompleted && !wasCompleted.current && !reduceMotion) {
			scale.value = withSequence(
				withTiming(0.82, { duration: 90 }),
				withSpring(1, { damping: 9, stiffness: 260 }),
			);
		}
		wasCompleted.current = task.isCompleted;
	}, [task.isCompleted, reduceMotion, scale]);
	const checkStyle = useAnimatedStyle(() => ({
		transform: [{ scale: scale.value }],
	}));

	const handleToggle = () => {
		if (!task.isCompleted) {
			Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
		}
		onToggle(task.id);
	};

	return (
		<View
			className="flex-row items-center gap-3 rounded-3xl px-3 py-3"
			style={
				task.isCompleted
					? brutalBox({ offset: 0, borderColor: MUTED_OUTLINE })
					: brutalBox({ offset: 4 })
			}
		>
			<Pressable
				onPress={handleToggle}
				hitSlop={8}
				accessibilityRole="checkbox"
				accessibilityState={{ checked: task.isCompleted }}
				accessibilityLabel={`Marcar "${task.name}" como ${
					task.isCompleted ? "pendiente" : "completada"
				}`}
				className="h-11 w-11 items-center justify-center"
			>
				<Animated.View
					style={[
						{
							width: 28,
							height: 28,
							borderRadius: 14,
							alignItems: "center",
							justifyContent: "center",
							borderWidth: 2.5,
							borderColor: OUTLINE,
							backgroundColor: task.isCompleted ? FILLS.mint : SURFACE,
						},
						checkStyle,
					]}
				>
					{task.isCompleted ? (
						<Check size={17} color={INK} strokeWidth={3.5} />
					) : null}
				</Animated.View>
			</Pressable>

			<Pressable
				onPress={onPress ? () => onPress(task.id) : undefined}
				disabled={!onPress}
				accessibilityRole={onPress ? "button" : undefined}
				accessibilityLabel={
					onPress
						? `Ver detalle de "${task.name}". ${task.dateBadge}${
								task.responsibleName ? `. Responsable: ${task.responsibleName}` : ""
							}`
						: undefined
				}
				className="min-w-0 flex-1 flex-row items-center gap-2 py-1 pr-1"
			>
				<View className="min-w-0 flex-1">
					<Text
						className={`text-base font-nunito-extrabold leading-6 ${
							task.isCompleted ? "text-ink-muted line-through" : "text-ink"
						}`}
						numberOfLines={2}
					>
						{task.name}
					</Text>

					<View className="mt-1.5 flex-row flex-wrap items-center gap-x-3 gap-y-1.5">
						{task.responsibleName ? (
							<View className="flex-row items-center gap-1.5">
								<Avatar
									initials={task.responsibleInitials ?? ""}
									colorIndex={task.responsibleColorIndex ?? 0}
									size={22}
								/>
								<Text
									className="max-w-[140px] text-[13px] font-nunito-semibold text-ink-soft"
									numberOfLines={1}
								>
									{task.responsibleName}
								</Text>
							</View>
						) : (
							<Text className="text-[13px] font-nunito-bold text-ink-soft">
								Sin asignar
							</Text>
						)}

						<View className="flex-row items-center gap-1">
							<Repeat size={13} color={INK_SOFT} strokeWidth={2.5} />
							<Text className="text-[13px] font-nunito-bold text-ink-soft">
								{FREQUENCY_LABELS[task.frequency]}
							</Text>
						</View>
					</View>
				</View>

				<View
					className="rounded-lg px-2 py-1"
					style={{
						backgroundColor: badgeBg,
						borderWidth: 2,
						borderColor: OUTLINE,
						transform: [{ rotate: "-2deg" }],
					}}
				>
					<Text className="text-xs font-nunito-black" style={{ color: INK }}>
						{task.dateBadge}
					</Text>
				</View>
			</Pressable>
		</View>
	);
}

export { BLUE as TASK_ACCENT };
