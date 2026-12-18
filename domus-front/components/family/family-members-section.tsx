import { useCallback } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Swipeable } from "react-native-gesture-handler";

import { Avatar } from "@/components/ui/avatar";
import { Pressable } from "@/components/ui/pressable";
import { BLUE, brutalBox, ERROR, FILLS, INK, OUTLINE, SURFACE } from "@/constants/colors";
import { HouseholdMember } from "@/constants/types";

type FamilyMembersSectionProps = {
	members: HouseholdMember[];
	currentUserId?: string;
	isLoading: boolean;
	isOwner: boolean;
	onToggleRole: (userId: string, currentRole: string) => void;
	onExpel: (userId: string, displayName: string) => void;
};

export function FamilyMembersSection({
	members,
	currentUserId,
	isLoading,
	isOwner,
	onToggleRole,
	onExpel,
}: FamilyMembersSectionProps) {
	return (
		<View>
			<View className="mb-3 flex-row items-baseline justify-between">
				<Text
					className="text-2xl font-nunito-black text-ink"
					accessibilityRole="header"
				>
					Integrantes
				</Text>
				{!isLoading && members.length > 0 ? (
					<Text className="text-sm font-nunito-bold text-ink-soft">
						{members.length} {members.length === 1 ? "persona" : "personas"}
					</Text>
				) : null}
			</View>

			{isLoading ? (
				<View className="items-center rounded-3xl py-8" style={brutalBox({ offset: 0 })}>
					<ActivityIndicator color={BLUE} />
				</View>
			) : members.length === 0 ? (
				<View className="rounded-3xl p-6" style={brutalBox({ offset: 0 })}>
					<Text className="text-center text-[15px] font-nunito-semibold text-ink-soft">
						Todavía no hay integrantes para mostrar.
					</Text>
				</View>
			) : (
				<View
					className="overflow-hidden rounded-[28px]"
					style={brutalBox({ offset: 4 })}
				>
					{members.map((member, index) => {
						const isCurrentUser = member.user_id === currentUserId;
						return (
							<View
								key={member.user_id}
								style={index > 0 ? { borderTopWidth: 2, borderTopColor: OUTLINE, borderStyle: "dashed" } : undefined}
							>
								<MemberRow
									member={member}
									index={index}
									isCurrentUser={isCurrentUser}
									canToggle={isOwner}
									onToggleRole={onToggleRole}
									canSwipe={isOwner && !member.is_creator && !isCurrentUser}
									onExpel={onExpel}
								/>
							</View>
						);
					})}
				</View>
			)}

			{isOwner && members.length > 1 ? (
				<Text className="mt-2 px-1 text-[13px] font-nunito-semibold text-ink-muted">
					Toca un rol para cambiarlo · Desliza a la izquierda para expulsar
				</Text>
			) : null}
		</View>
	);
}

function MemberRow({
	member,
	index,
	isCurrentUser,
	canToggle,
	onToggleRole,
	canSwipe,
	onExpel,
}: {
	member: HouseholdMember;
	index: number;
	isCurrentUser: boolean;
	canToggle: boolean;
	onToggleRole: (userId: string, currentRole: string) => void;
	canSwipe: boolean;
	onExpel: (userId: string, displayName: string) => void;
}) {
	const displayName = getDisplayName(member);
	const roleLabel = getRoleLabel(member.role);
	const isAdmin = member.role.toUpperCase() === "OWNER";
	const roleBg = isAdmin ? FILLS.sky : SURFACE;

	const renderRightActions = useCallback(() => {
		if (!canSwipe) return null;
		return (
			<Pressable
				onPress={() => onExpel(member.user_id, displayName)}
				className="w-24 items-center justify-center"
				style={{ backgroundColor: ERROR }}
				accessibilityRole="button"
				accessibilityLabel={`Expulsar a ${displayName}`}
			>
				<Text className="text-sm font-nunito-extrabold text-white">Expulsar</Text>
			</Pressable>
		);
	}, [canSwipe, member.user_id, displayName, onExpel]);

	const roleChip = (
		<Text className="text-[13px] font-nunito-black" style={{ color: INK }}>
			{roleLabel}
		</Text>
	);

	const row = (
		<View
			className="min-h-[76px] flex-row items-center gap-3.5 px-4 py-3"
			style={{ backgroundColor: SURFACE }}
		>
			<Avatar
				initials={getInitials(member)}
				colorIndex={index}
				size={48}
				showPresence={isCurrentUser}
			/>

			<View className="min-w-0 flex-1">
				<Text className="text-base font-nunito-extrabold text-ink" numberOfLines={1}>
					{displayName}
				</Text>
				{isCurrentUser ? (
					<Text className="text-sm font-nunito-semibold text-ink-soft">Tú · Activo hoy</Text>
				) : null}
			</View>

			{canToggle ? (
				<Pressable
					onPress={() => onToggleRole(member.user_id, member.role)}
					hitSlop={8}
					accessibilityRole="button"
					accessibilityLabel={`Cambiar rol de ${displayName}. Rol actual: ${roleLabel}`}
					className="min-h-[36px] flex-row items-center gap-1 rounded-xl px-3"
					style={({ pressed }) => [
						brutalBox({ bg: roleBg, offset: pressed ? 0 : 2 }),
						pressed ? { transform: [{ translateX: 1 }, { translateY: 1 }] } : null,
					]}
				>
					{roleChip}
				</Pressable>
			) : (
				<View
					className="min-h-[32px] justify-center rounded-xl px-3"
					style={brutalBox({ bg: roleBg, offset: 0 })}
				>
					{roleChip}
				</View>
			)}
		</View>
	);

	if (!canSwipe) {
		return row;
	}

	return (
		<Swipeable renderRightActions={renderRightActions} overshootRight={false}>
			{row}
		</Swipeable>
	);
}

function getDisplayName(member: HouseholdMember) {
	return [member.name, member.paternal_surname].filter(Boolean).join(" ");
}

function getInitials(member: HouseholdMember) {
	const first = member.name?.trim()[0] ?? "";
	const last = member.paternal_surname?.trim()[0] ?? "";
	const fallback = member.name
		?.trim()
		.split(" ")
		.slice(0, 2)
		.map((part) => part[0])
		.join("");

	return `${first}${last || fallback?.[1] || ""}`.toUpperCase();
}

function getRoleLabel(role: string) {
	return role.toUpperCase() === "OWNER" ? "Administrador" : "Miembro";
}
