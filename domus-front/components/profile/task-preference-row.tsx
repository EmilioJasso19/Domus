import { ThumbsDown, ThumbsUp } from "lucide-react-native";
import React from "react";
import { Text, View } from "react-native";

import { Pressable } from "@/components/ui/pressable";
import { brutalBox, FILLS, INK, pressedShift, SURFACE, TONES } from "@/constants/colors";
import type {
	PreferenceValue,
	TaskPreference,
} from "@/constants/types";

type TaskPreferenceRowProps = {
	task: TaskPreference;
	value: PreferenceValue;
	onChange: (next: PreferenceValue) => void;
};

export function TaskPreferenceRow({
	task,
	value,
	onChange,
}: TaskPreferenceRowProps) {
	const Icon = task.icon;

	// Cada botón alterna entre su estado activo y neutral.
	const toggle = (target: Exclude<PreferenceValue, "neutral">) =>
		onChange(value === target ? "neutral" : target);

	const isLiked = value === "like";
	const isDisliked = value === "dislike";

	return (
		<View
			className="min-h-[72px] flex-row items-center gap-3 rounded-3xl px-4 py-3"
			style={brutalBox({ offset: 4 })}
		>
			<View
				className="h-11 w-11 items-center justify-center rounded-xl"
				style={brutalBox({ bg: task.tint, offset: 0 })}
			>
				<Icon size={21} color={task.iconColor} />
			</View>

			<View className="min-w-0 flex-1">
				<Text className="text-base font-nunito-extrabold text-ink" numberOfLines={2}>
					{task.name}
				</Text>
				{value !== "neutral" ? (
					<Text
						className="text-[13px] font-nunito-extrabold"
						style={{ color: isLiked ? TONES.mint.ink : TONES.peach.ink }}
					>
						{isLiked ? "Me gusta" : "Prefiero evitarla"}
					</Text>
				) : null}
			</View>

			<View className="flex-row items-center gap-2">
				<PreferenceButton
					active={isDisliked}
					tone="peach"
					accessibilityLabel={`No me gusta ${task.name}`}
					onPress={() => toggle("dislike")}
				>
					<ThumbsDown
						size={20}
						color={INK}
						fill={isDisliked ? SURFACE : "transparent"}
					/>
				</PreferenceButton>

				<PreferenceButton
					active={isLiked}
					tone="mint"
					accessibilityLabel={`Me gusta ${task.name}`}
					onPress={() => toggle("like")}
				>
					<ThumbsUp
						size={20}
						color={INK}
						fill={isLiked ? SURFACE : "transparent"}
					/>
				</PreferenceButton>
			</View>
		</View>
	);
}

function PreferenceButton({
	active,
	tone,
	accessibilityLabel,
	onPress,
	children,
}: {
	active: boolean;
	tone: "mint" | "peach";
	accessibilityLabel: string;
	onPress: () => void;
	children: React.ReactNode;
}) {
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityState={{ selected: active }}
			accessibilityLabel={accessibilityLabel}
			className="h-11 w-11 items-center justify-center rounded-xl"
			style={({ pressed }) => [
				brutalBox({ bg: active ? FILLS[tone] : SURFACE, offset: active ? 0 : 3 }),
				active ? { transform: [{ translateX: 2 }, { translateY: 2 }] } : pressedShift(pressed, 3),
			]}
		>
			{children}
		</Pressable>
	);
}
