import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { LogOut, UserPlus } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
	Alert,
	RefreshControl,
	ScrollView,
	Share,
	Text,
	View,
} from "react-native";
import Toast from "react-native-toast-message";

import {
	expelMember,
	getHomeActivity,
	getHomeDetails,
	getHomeMembers,
	leaveHome,
	regenerateInvitationCode,
	updateMemberRole,
} from "@/api/homes";
import { EmptyState } from "@/components/empty-state";
import { FamilyInvitationCard } from "@/components/family/family-invitation-card";
import { FamilyMembersSection } from "@/components/family/family-members-section";
import { WeeklyActivitySection } from "@/components/family/weekly-activity-section";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { BACKGROUND, BLUE, ERROR, INK } from "@/constants/colors";
import {
	HomeItem,
	HouseholdMember,
	RecentActivity,
	WeeklyActivityItem,
} from "@/constants/types";
import { useAuthStore } from "@/store/auth-store";
import { useHomeStore } from "@/store/home-store";

// Agrupa las tareas completadas de la semana por integrante y las ordena de
// mayor a menor cantidad (ranking de actividad).
function aggregateWeeklyActivity(
	activity: RecentActivity[],
): WeeklyActivityItem[] {
	const byUser = new Map<string, { name: string; count: number }>();
	for (const item of activity) {
		const existing = byUser.get(item.user_id);
		if (existing) existing.count += 1;
		else byUser.set(item.user_id, { name: item.user_name, count: 1 });
	}
	return Array.from(byUser.entries())
		.map(([userId, v]) => ({
			userId,
			name: v.name,
			completedTasks: v.count,
		}))
		.sort((a, b) => b.completedTasks - a.completedTasks);
}

export default function FamilyScreen() {
	const router = useRouter();
	const { user } = useAuthStore();
	const { households, householdIdSelected, selectedHome, refreshHomes } =
		useHomeStore();

	const [home, setHome] = useState<HomeItem | null>(null);
	const [members, setMembers] = useState<HouseholdMember[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [pendingRoles, setPendingRoles] = useState<Map<string, string>>(
		new Map(),
	);
	const [savingRoles, setSavingRoles] = useState(false);
	const [isRefreshingCode, setIsRefreshingCode] = useState(false);
	const [weeklyActivity, setWeeklyActivity] = useState<WeeklyActivityItem[]>(
		[],
	);

	const currentUserRole = members.find((m) => m.user_id === user?.id)?.role;
	const isOwner = currentUserRole?.toUpperCase() === "OWNER";
	const hasRoleChanges = pendingRoles.size > 0;

	const fallbackHome = useMemo(
		() =>
			selectedHome ??
			households.find((household) => household.id === householdIdSelected) ??
			null,
		[selectedHome, households, householdIdSelected],
	);

	const activeHome = home ?? fallbackHome;

	// Mismo color por integrante que en Tareas (índice en la lista del hogar).
	const colorIndexByUser = useMemo(
		() => new Map(members.map((m, index) => [m.user_id, index] as const)),
		[members],
	);

	const loadFamilyData = useCallback(
		async (showRefresh = false) => {
			if (!householdIdSelected) {
				setHome(null);
				setMembers([]);
				setWeeklyActivity([]);
				setIsLoading(false);
				setIsRefreshing(false);
				return;
			}

			if (showRefresh) {
				setIsRefreshing(true);
			} else {
				setIsLoading(true);
			}
			setError(null);

			const [homeResult, membersResult, activityResult] =
				await Promise.allSettled([
					getHomeDetails(householdIdSelected),
					getHomeMembers(householdIdSelected),
					getHomeActivity(householdIdSelected),
				]);

			if (homeResult.status === "fulfilled") {
				setHome(homeResult.value.home);
			}

			if (membersResult.status === "fulfilled") {
				setMembers(membersResult.value);
			} else {
				setMembers([]);
			}

			if (activityResult.status === "fulfilled") {
				setWeeklyActivity(aggregateWeeklyActivity(activityResult.value));
			} else {
				setWeeklyActivity([]);
			}

			if (
				homeResult.status === "rejected" &&
				membersResult.status === "rejected"
			) {
				setError("No pudimos cargar la información del hogar.");
			}

			setIsLoading(false);
			setIsRefreshing(false);
		},
		[householdIdSelected],
	);

	useEffect(() => {
		loadFamilyData();
	}, [loadFamilyData]);

	const handleCopyCode = useCallback(async () => {
		if (!activeHome?.invitation_code) return;
		await Clipboard.setStringAsync(activeHome.invitation_code);
		Toast.show({
			type: "success",
			text1: "Código copiado",
			text2: "Listo para compartir con tu hogar.",
		});
	}, [activeHome?.invitation_code]);

	const handleShareCode = useCallback(async () => {
		if (!activeHome?.invitation_code) return;

		await Share.share({
			message: `Únete a ${activeHome.name} en Domus con este código: ${activeHome.invitation_code}`,
		});
	}, [activeHome?.invitation_code, activeHome?.name]);

	const handleLeave = useCallback(async () => {
		if (!householdIdSelected) return;
		try {
			await leaveHome(householdIdSelected);
			// refreshHomes reselecciona el primer hogar restante (o null).
			const remaining = await refreshHomes();
			if (remaining.length > 0) {
				Toast.show({ type: "success", text1: "Has abandonado el hogar" });
			} else {
				router.replace("/(tabs)");
			}
		} catch (err: any) {
			Toast.show({
				type: "error",
				text1: "No se pudo salir del hogar",
				text2:
					err?.response?.data?.message ??
					"Ocurrió un error. Inténtalo de nuevo.",
			});
		}
	}, [householdIdSelected, refreshHomes, router]);

	const handleLeavePrompt = useCallback(() => {
		Alert.alert(
			"Abandonar hogar",
			"¿Seguro que quieres salir de este hogar?\n\n• Perderás acceso a las tareas y la agenda compartida\n• Tus preferencias se eliminarán\n• Tus tareas pendientes quedarán sin asignar",
			[
				{ text: "Cancelar", style: "cancel" },
				{ text: "Salir", style: "destructive", onPress: handleLeave },
			],
		);
	}, [handleLeave]);

	const handleToggleRole = useCallback(
		(userId: string, currentRole: string) => {
			const newRole = currentRole.toUpperCase() === "OWNER" ? "MEMBER" : "OWNER";
			setPendingRoles((prev) => {
				const next = new Map(prev);
				next.set(userId, newRole);
				return next;
			});
		},
		[],
	);

	const handleSaveRoles = useCallback(async () => {
		if (!householdIdSelected || !hasRoleChanges || savingRoles) return;
		setSavingRoles(true);
		try {
			await Promise.all(
				Array.from(pendingRoles.entries()).map(([userId, role]) =>
					updateMemberRole(householdIdSelected, userId, role),
				),
			);
			setPendingRoles(new Map());
			await loadFamilyData(true);
			Toast.show({ type: "success", text1: "Roles actualizados" });
		} catch (err: any) {
			const msg =
				err?.response?.data?.message ?? "No se pudieron guardar los cambios.";
			Toast.show({ type: "error", text1: msg });
		} finally {
			setSavingRoles(false);
		}
	}, [
		householdIdSelected,
		hasRoleChanges,
		savingRoles,
		pendingRoles,
		loadFamilyData,
	]);

	const handleExpel = useCallback(
		async (userId: string) => {
			if (!householdIdSelected) return;
			try {
				await expelMember(householdIdSelected, userId);
				await loadFamilyData(true);
				Toast.show({ type: "success", text1: "Integrante expulsado" });
			} catch (err: any) {
				Toast.show({
					type: "error",
					text1: err?.response?.data?.message ?? "No se pudo expulsar al integrante",
				});
			}
		},
		[householdIdSelected, loadFamilyData],
	);

	const handleExpelPrompt = useCallback(
		(userId: string, displayName: string) => {
			Alert.alert(
				"Expulsar integrante",
				`¿Seguro que quieres expulsar a ${displayName} del hogar?\n\n• Perderá acceso a las tareas y la agenda compartida\n• Sus preferencias se eliminarán\n• Sus tareas pendientes quedarán sin asignar`,
				[
					{ text: "Cancelar", style: "cancel" },
					{
						text: "Expulsar",
						style: "destructive",
						onPress: () => handleExpel(userId),
					},
				],
			);
		},
		[handleExpel],
	);

	const handleRefreshCode = useCallback(async () => {
		if (!householdIdSelected || !activeHome || isRefreshingCode) return;
		setIsRefreshingCode(true);
		try {
			const { invitation_code } =
				await regenerateInvitationCode(householdIdSelected);
			setHome((prev) => (prev ? { ...prev, invitation_code } : null));
			Toast.show({ type: "success", text1: "Código actualizado" });
		} catch (err: any) {
			Toast.show({
				type: "error",
				text1: err?.response?.data?.message ?? "No se pudo actualizar el código",
			});
		} finally {
			setIsRefreshingCode(false);
		}
	}, [householdIdSelected, activeHome, isRefreshingCode]);

	return (
		<View className="flex-1" style={{ backgroundColor: BACKGROUND }}>
			<ScrollView
				className="flex-1"
				contentContainerClassName="px-5 pb-32 pt-4"
				showsVerticalScrollIndicator={false}
				refreshControl={
					<RefreshControl
						refreshing={isRefreshing}
						onRefresh={() => loadFamilyData(true)}
						tintColor={BLUE}
						colors={[BLUE]}
					/>
				}
			>
				<View className="mb-5">
					<Text
						className="text-[34px] font-nunito-black leading-[42px] text-ink"
						accessibilityRole="header"
					>
						Mi familia
					</Text>
					<Text className="text-[15px] font-nunito-bold text-ink-soft">
						Quiénes hacen equipo en casa
					</Text>
				</View>

				{!householdIdSelected ? (
					<EmptyState title="Selecciona un hogar" subtitle="Cuando tengas un hogar activo, aquí verás el código de invitación y sus integrantes." />
				) : (
					<View className="gap-8">
						<FamilyInvitationCard
								householdName={activeHome?.name}
								invitationCode={activeHome?.invitation_code}
								isLoading={isLoading && !activeHome}
								onCopy={handleCopyCode}
								onShare={handleShareCode}
								onRefreshCode={handleRefreshCode}
								isRefreshingCode={isRefreshingCode}
								isOwner={isOwner}
							/>

						{error ? <Notice message={error} /> : null}

						<View className="gap-3">
							<FamilyMembersSection
								members={members.map((m) => ({
									...m,
									role: pendingRoles.get(m.user_id) ?? m.role,
								}))}
								currentUserId={user?.id}
								isLoading={isLoading}
								isOwner={isOwner}
								onToggleRole={handleToggleRole}
								onExpel={handleExpelPrompt}
							/>

							<Button
								variant="accent"
								label="Invitar a alguien más"
								accessibilityLabel="Invitar a alguien más"
								icon={<UserPlus size={20} color={INK} strokeWidth={2.5} />}
								onPress={handleShareCode}
								disabled={!activeHome?.invitation_code}
							/>
						</View>

						<WeeklyActivitySection
							items={weeklyActivity}
							colorIndexByUser={colorIndexByUser}
						/>

						<Button
							variant="danger"
							size="md"
							label="Salir del hogar"
							icon={<LogOut size={20} color={ERROR} />}
							onPress={handleLeavePrompt}
						/>
					</View>
				)}
			</ScrollView>

			{/* ── Botón Guardar: visible solo cuando hay cambios de rol pendientes ── */}
			{hasRoleChanges ? (
				<View
					className="absolute inset-x-0 bottom-0 px-5 pb-6 pt-3"
					style={{ backgroundColor: BACKGROUND }}
				>
					<Button
						label="Guardar cambios"
						onPress={handleSaveRoles}
						loading={savingRoles}
					/>
				</View>
			) : null}
		</View>
	);
}
