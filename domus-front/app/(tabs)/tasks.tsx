import { useFocusEffect, useRouter } from "expo-router";
import { Search, Sparkles, X } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	Platform,
	Pressable,
	RefreshControl,
	ScrollView,
	Text,
	TextInput,
	UIManager,
	View,
} from "react-native";
import Toast from "react-native-toast-message";

import { getHomeMembers } from "@/api/homes";
import {
	type ApiTask,
	assignAllForHome,
	getTasks,
	toggleTaskCompletion,
} from "@/api/tasks";
import { EmptyState } from "@/components/empty-state";
import { SectionEmpty } from "@/components/section-empty";
import { TaskCard, type TaskCardModel } from "@/components/tasks/task-card";
import { TaskSection } from "@/components/tasks/task-section";
import { Button } from "@/components/ui/button";
import { IconTile } from "@/components/ui/icon-tile";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
	BACKGROUND,
	BLUE,
	brutalBox,
	FILLS,
	hardShadow,
	INK,
	OUTLINE,
	PLACEHOLDER,
	SURFACE,
	TONES,
} from "@/constants/colors";
import { HouseholdMember } from "@/constants/types";
import { buildDateBadge, toDateKey } from "@/helpers/date-badge";
import { useHomeStore } from "@/store/home-store";

// LayoutAnimation (used by the collapsible sections) needs to be enabled on Android.
if (
	Platform.OS === "android" &&
	UIManager.setLayoutAnimationEnabledExperimental
) {
	UIManager.setLayoutAnimationEnabledExperimental(true);
}

type TaskFilter = "pending" | "completed";

// Una ocurrencia con fecha más allá de este umbral se considera "lejana": al
// asignarla ahora, preferencias y horarios pueden cambiar antes de su fecha.
const FAR_DUE_THRESHOLD_DAYS = 7;

// ── Date helpers ────────────────────────────────────────────────────────────
function dueKey(task: ApiTask): string {
	return task.due_date ? task.due_date.slice(0, 10) : "";
}


export default function TasksScreen() {
	const router = useRouter();
	const { householdIdSelected } = useHomeStore();
	const refreshKey = useHomeStore((s) => s.refreshKey);

	const [tasks, setTasks] = useState<ApiTask[]>([]);
	const [members, setMembers] = useState<HouseholdMember[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [isAssigning, setIsAssigning] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const [filter, setFilter] = useState<TaskFilter>("pending");
	const [search, setSearch] = useState("");
	const [searchFocused, setSearchFocused] = useState(false);
	const [hoyExpanded, setHoyExpanded] = useState(true);
	const [proximasExpanded, setProximasExpanded] = useState(true);

	const { todayKey, tomorrowKey } = useMemo(() => {
		const now = new Date();
		const tomorrow = new Date(now);
		tomorrow.setDate(now.getDate() + 1);
		return { todayKey: toDateKey(now), tomorrowKey: toDateKey(tomorrow) };
	}, []);

	const loadData = useCallback(
		async (showRefresh = false) => {
			if (!householdIdSelected) {
				setTasks([]);
				setMembers([]);
				setIsLoading(false);
				setIsRefreshing(false);
				return;
			}

			if (showRefresh) setIsRefreshing(true);
			else setIsLoading(true);
			setError(null);

			const [tasksResult, membersResult] = await Promise.allSettled([
				getTasks({ home_id: householdIdSelected }),
				getHomeMembers(householdIdSelected),
			]);

			if (tasksResult.status === "fulfilled") {
				setTasks(tasksResult.value);
			} else {
				setTasks([]);
				setError("No pudimos cargar las tareas del hogar.");
			}

			setMembers(
				membersResult.status === "fulfilled" ? membersResult.value : [],
			);

			setIsLoading(false);
			setIsRefreshing(false);
		},
		[householdIdSelected],
	);

	useFocusEffect(
		useCallback(() => {
			loadData();
		}, [loadData]),
	);

	// Una mutación de tareas (completar/reasignar/eliminar) incrementa refreshKey;
	// refrescamos la lista aunque la pantalla ya esté montada y enfocada. Se omite
	// la primera ejecución para no duplicar la carga inicial del useFocusEffect.
	const didMountRef = useRef(false);
	useEffect(() => {
		if (!didMountRef.current) {
			didMountRef.current = true;
			return;
		}
		loadData();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [refreshKey]);

	// Resolve responsible members so each card can show a name + initials chip.
	const memberMap = useMemo(() => {
		const map = new Map<
			string,
			{ name: string; initials: string; colorIndex: number }
		>();
		members.forEach((member, index) => {
			const initials =
				`${member.name?.[0] ?? ""}${member.paternal_surname?.[0] ?? ""}`.toUpperCase();
			map.set(member.user_id, { name: member.name, initials, colorIndex: index });
		});
		return map;
	}, [members]);

	const toModel = useCallback(
		(task: ApiTask): TaskCardModel => {
			const member = task.responsible_id
				? memberMap.get(task.responsible_id)
				: undefined;
			return {
				id: task.id,
				name: task.name,
				frequency: task.frequency_type,
				isCompleted: task.is_completed,
				responsibleName: member?.name ?? null,
				responsibleInitials: member?.initials ?? null,
				responsibleColorIndex: member?.colorIndex ?? 0,
				dateBadge: buildDateBadge(dueKey(task), todayKey, tomorrowKey),
			};
		},
		[memberMap, todayKey, tomorrowKey],
	);

	const { hoy, proximas, completed } = useMemo(() => {
		const normalizedSearch = search.trim().toLowerCase();
		const matchesSearch = (task: ApiTask) =>
			!normalizedSearch || task.name.toLowerCase().includes(normalizedSearch);

		const visible = tasks.filter(matchesSearch);
		const pending = visible.filter((task) => !task.is_completed);

		return {
			hoy: pending.filter((task) => dueKey(task) <= todayKey),
			proximas: pending.filter((task) => dueKey(task) > todayKey),
			completed: visible.filter((task) => task.is_completed),
		};
	}, [tasks, search, todayKey]);

	const handleOpen = useCallback(
		(id: string) => router.push(`/tasks/${id}`),
		[router],
	);

	const handleToggle = useCallback(async (id: string) => {
		// Optimistic flip; revert if the backend rejects (e.g. not the responsible).
		setTasks((prev) =>
			prev.map((task) =>
				task.id === id ? { ...task, is_completed: !task.is_completed } : task,
			),
		);
		try {
			await toggleTaskCompletion(id);
		} catch (err: any) {
			setTasks((prev) =>
				prev.map((task) =>
					task.id === id ? { ...task, is_completed: !task.is_completed } : task,
				),
			);
			Toast.show({
				type: "error",
				text1: "No se pudo actualizar la tarea",
				text2:
					err?.response?.data?.message ??
					"Solo el responsable puede completarla.",
			});
		}
	}, []);

	// Pending occurrences that nobody is responsible for yet — the ones the
	// auto-assignment algorithm can act on.
	const unassignedCount = useMemo(
		() =>
			tasks.filter((task) => !task.completed_at && !task.responsible_id).length,
		[tasks],
	);

	const performAssignAll = useCallback(async () => {
		if (!householdIdSelected) return;
		setIsAssigning(true);
		try {
			const result = await assignAllForHome(householdIdSelected);
			await loadData(true);
			if (result.unassigned.length > 0) {
				Toast.show({
					type: "info",
					text1: `${result.assigned.length} tarea(s) asignada(s)`,
					text2: `${result.unassigned.length} sin nadie disponible.`,
				});
			} else {
				Toast.show({
					type: "success",
					text1: "Pendientes asignadas",
					text2: `${result.assigned.length} tarea(s) repartida(s).`,
				});
			}
		} catch (err: any) {
			Toast.show({
				type: "error",
				text1: "No se pudieron asignar las tareas",
				text2:
					err?.response?.data?.message ?? "Ocurrió un error inesperado.",
			});
		} finally {
			setIsAssigning(false);
		}
	}, [householdIdSelected, loadData]);

	const handleAssignAll = useCallback(() => {
		if (!householdIdSelected || isAssigning) return;

		// Umbral = hoy + N días. Las pendientes sin responsable cuya fecha lo
		// rebase son "lejanas": avisamos antes de asignar.
		const threshold = new Date();
		threshold.setDate(threshold.getDate() + FAR_DUE_THRESHOLD_DAYS);
		const thresholdKey = toDateKey(threshold);

		const hasFarTasks = tasks.some(
			(task) =>
				!task.completed_at &&
				!task.responsible_id &&
				dueKey(task) > thresholdKey,
		);

		if (hasFarTasks) {
			Alert.alert(
				"Asignar tareas",
				"Algunas tareas tienen una fecha de entrega lejana. Como las preferencias y los horarios de disponibilidad pueden cambiar antes de esa fecha, la asignación podría volverse imprecisa. ¿Quieres asignarlas de todos modos?",
				[
					{ text: "Cancelar", style: "cancel" },
					{ text: "Asignar de todos modos", onPress: () => performAssignAll() },
				],
			);
			return;
		}

		performAssignAll();
	}, [householdIdSelected, isAssigning, tasks, performAssignAll]);

	const pendingCount = hoy.length + proximas.length;

	return (
		<View className="flex-1" style={{ backgroundColor: BACKGROUND }}>
			<ScrollView
				className="flex-1"
				contentContainerClassName="px-5 pb-16"
				keyboardShouldPersistTaps="handled"
				showsVerticalScrollIndicator={false}
				refreshControl={
					<RefreshControl
						refreshing={isRefreshing}
						onRefresh={() => loadData(true)}
						tintColor={BLUE}
						colors={[BLUE]}
					/>
				}
			>
				{/* ── Título ── */}
				<View className="pb-5 pt-4">
					<Text
						className="text-[34px] font-nunito-black leading-[42px] text-ink"
						accessibilityRole="header"
					>
						Tareas
					</Text>
					<Text className="text-[15px] font-nunito-bold text-ink-soft">
						Lo que está pasando en casa
					</Text>
				</View>

				{/* ── Search ── */}
				<View
					className="mb-5 h-14 flex-row items-center gap-3 rounded-2xl px-4"
					style={brutalBox({ offset: 4, shadowColor: searchFocused ? BLUE : FILLS.sun })}
				>
					<Search size={20} color={INK} strokeWidth={2.5} />
					<TextInput
						value={search}
						onChangeText={setSearch}
						placeholder="Buscar tareas..."
						placeholderTextColor={PLACEHOLDER}
						returnKeyType="search"
						accessibilityLabel="Buscar tareas"
						onFocus={() => setSearchFocused(true)}
						onBlur={() => setSearchFocused(false)}
						className="h-full flex-1 font-nunito-semibold text-base text-ink"
					/>
					{search.length > 0 ? (
						<Pressable
							onPress={() => setSearch("")}
							hitSlop={10}
							accessibilityRole="button"
							accessibilityLabel="Borrar búsqueda"
							className="h-8 w-8 items-center justify-center rounded-lg"
							style={{ backgroundColor: SURFACE, borderWidth: 2, borderColor: OUTLINE }}
						>
							<X size={16} color={INK} strokeWidth={2.5} />
						</Pressable>
					) : null}
				</View>

				{/* ── Filter tabs ── */}
				<View className="mb-6">
					<SegmentedControl
						accessibilityLabel="Filtrar tareas"
						value={filter}
						onChange={setFilter}
						options={[
							{ key: "pending", label: "Pendientes" },
							{ key: "completed", label: "Completadas" },
						]}
					/>
				</View>

				{/* ── Assign pending ── */}
				{filter === "pending" && unassignedCount > 0 ? (
					<AssignPendingButton
						count={unassignedCount}
						loading={isAssigning}
						onPress={handleAssignAll}
					/>
				) : null}

				{/* ── Content ── */}
				{isLoading ? (
					<View className="items-center py-12">
						<ActivityIndicator color={BLUE} />
					</View>
				) : error ? (
					<ErrorState message={error} onRetry={() => loadData()} />
				) : !householdIdSelected ? (
					<EmptyState
						title="Selecciona un hogar"
						subtitle="Cuando tengas un hogar activo, aquí verás sus tareas."
					/>
				) : filter === "pending" ? (
					pendingCount === 0 ? (
						<EmptyState
							tone="mint"
							mascotMood="greeting"
							title="No hay tareas pendientes 🎉"
							subtitle="Tu hogar está al día."
						/>
					) : (
						<View className="gap-7">
							<TaskSection
								title="Hoy"
								tone="sun"
								count={hoy.length}
								expanded={hoyExpanded}
								onToggle={() => setHoyExpanded((prev) => !prev)}
							>
								{hoy.length === 0 ? (
									<SectionEmpty message="Nada para hoy." />
								) : (
									hoy.map((task) => (
										<TaskCard
											key={task.id}
											task={toModel(task)}
											onToggle={handleToggle}
											onPress={handleOpen}
										/>
									))
								)}
							</TaskSection>

							<TaskSection
								title="Próximas"
								tone="lilac"
								count={proximas.length}
								expanded={proximasExpanded}
								onToggle={() => setProximasExpanded((prev) => !prev)}
							>
								{proximas.length === 0 ? (
									<SectionEmpty message="No hay tareas próximas." />
								) : (
									proximas.map((task) => (
										<TaskCard
											key={task.id}
											task={toModel(task)}
											onToggle={handleToggle}
											onPress={handleOpen}
										/>
									))
								)}
							</TaskSection>
						</View>
					)
				) : completed.length === 0 ? (
					<EmptyState
						title="Aún no hay tareas completadas"
						subtitle="Las tareas que el hogar termine aparecerán aquí."
					/>
				) : (
					<View className="gap-3">
						{completed.map((task) => (
							<TaskCard
								key={task.id}
								task={toModel(task)}
								onToggle={handleToggle}
								onPress={handleOpen}
							/>
						))}
					</View>
				)}
			</ScrollView>
		</View>
	);
}

// Reparto automático de pendientes sin responsable: bloque de color propio
// para que se lea como una ayuda del hogar, no como un botón más.
function AssignPendingButton({
	count,
	loading,
	onPress,
}: {
	count: number;
	loading: boolean;
	onPress: () => void;
}) {
	return (
		<View
			className="mb-7 flex-row items-center gap-4 rounded-[28px] p-4"
			style={brutalBox({ bg: TONES.blue.wash, offset: 4 })}
		>
			<View style={[{ borderRadius: 14 }, hardShadow(2), { transform: [{ rotate: "-6deg" }] }]}>
				<IconTile bg={FILLS.sun} size={48}>
					<Sparkles size={22} color={INK} />
				</IconTile>
			</View>
			<View className="flex-1">
				<Text className="text-[15px] font-nunito-black text-ink">
					{count === 1 ? "1 tarea sin responsable" : `${count} tareas sin responsable`}
				</Text>
				<View className="mt-2 self-start">
					<Button
						size="md"
						label={loading ? "Asignando..." : `Asignar pendientes (${count})`}
						onPress={onPress}
						loading={loading}
					/>
				</View>
			</View>
		</View>
	);
}

function ErrorState({
	message,
	onRetry,
}: {
	message: string;
	onRetry: () => void;
}) {
	return (
		<View
			className="mt-2 items-center rounded-[28px] px-8 py-9"
			style={brutalBox({ bg: TONES.peach.wash, offset: 0 })}
		>
			<Text className="text-center text-xl font-nunito-black text-ink">
				Algo no salió bien
			</Text>
			<Text className="mt-1.5 text-center text-[15px] font-nunito leading-6 text-ink-soft">
				{message}
			</Text>
			<Button
				size="md"
				variant="secondary"
				label="Reintentar"
				onPress={onRetry}
				className="mt-5"
			/>
		</View>
	);
}
