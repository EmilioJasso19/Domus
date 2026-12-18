import {
	BottomSheetModal,
	BottomSheetModalProvider,
	BottomSheetView,
} from "@gorhom/bottom-sheet";
import { useFocusEffect, useRouter } from "expo-router";
import {
	CalendarDays,
	Check,
	ChevronDown,
	Clock,
	Plus,
	Users as UsersIcon,
} from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
	ActivityIndicator,
	Platform,
	Pressable,
	ScrollView,
	Text,
	UIManager,
	View,
} from "react-native";

import axios from "@/api/axios";
import { getPet } from "@/api/virtual-pet";
import { EmptyState } from "@/components/empty-state";
import { PetDisplay } from "@/components/home/pet-display";
import {
	HouseholdOption,
	HouseholdSwitcher,
	SheetAction,
} from "@/components/household/household-switcher";
import { IconTile } from "@/components/ui/icon-tile";
import {
	SheetBackdrop,
	sheetBackgroundStyle,
	sheetHandleIndicatorStyle,
	SheetTitle,
} from "@/components/ui/sheet";
import {
	BACKGROUND,
	BLUE,
	brutalBox,
	FILLS,
	hardShadow,
	INK,
	OUTLINE,
	TONES,
} from "@/constants/colors";
import { HomeItem } from "@/constants/types";
import { buildDateBadge, toDateKey } from "@/helpers/date-badge";
import { useAuthStore } from "@/store/auth-store";
import { useHomeStore } from "@/store/home-store";
import { animateNextLayout } from "@/utils/motion";

// Habilitar LayoutAnimation en Android (para el desplegable)
if (
	Platform.OS === "android" &&
	UIManager.setLayoutAnimationEnabledExperimental
) {
	UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Fila de GET /task-occurrences tal como la consume esta pantalla (ocurrencia
// con su plantilla anidada en `task`).
type HomeOccurrence = {
	id: string;
	due_date: string;
	due_time?: string | null;
	task: { name: string };
};

export default function DashboardScreen() {
	const router = useRouter();
	const { user } = useAuthStore();
	const { households, householdIdSelected, selectHome, setHouseholds, refreshHomes } = useHomeStore();
	const sheetRef = useRef<BottomSheetModal>(null);

	const [homes, setHomes] = useState<HomeItem[]>([]);
	const [upcoming, setUpcoming] = useState<HomeOccurrence[]>([]);
	const [completedToday, setCompletedToday] = useState<HomeOccurrence[]>([]);
	const [showCompleted, setShowCompleted] = useState(false);
	const [isLoading, setIsLoading] = useState(true);
	const [petName, setPetName] = useState("");

	const greeting = (() => {
		const h = new Date().getHours();
		if (h < 12) return "Buenos días";
		if (h < 19) return "Buenas tardes";
		return "Buenas noches";
	})();

	const todayLabel = new Date().toLocaleDateString("es-MX", {
		weekday: "long",
		day: "numeric",
		month: "long",
		year: "numeric",
	});

	const { todayKey, tomorrowKey } = useMemo(() => {
		const now = new Date();
		const tomorrow = new Date(now);
		tomorrow.setDate(now.getDate() + 1);
		return { todayKey: toDateKey(now), tomorrowKey: toDateKey(tomorrow) };
	}, []);

	useEffect(() => {
		axios
			.get("/homes/me")
			.then((res) => setHomes(res.data))
			.catch(() => setHomes([]));
	}, []);

	useFocusEffect(
		useCallback(() => {
			if (!householdIdSelected) setHouseholds([...households]);
			setIsLoading(true);

			// Los puntos del hogar cambian al completar tareas; re-sincroniza el
			// store al enfocar la vista para que el encabezado y la mascota
			// reflejen el valor actual.
			refreshHomes().catch(() => { });

			// Nombre de la mascota: independiente del bloque de tareas.
			if (householdIdSelected) {
				getPet(householdIdSelected)
					.then((pet) => setPetName(pet.name))
					.catch(() => { });
			}

			Promise.all([
				axios.get("/task-occurrences", {
					params: {
						home_id: householdIdSelected,
						user_id: user?.id,
						completed: "false",
					},
				}),

				axios.get("/task-occurrences", {
					params: {
						home_id: householdIdSelected,
						completed: "true",
						date: "today",
					},
				}),
			])
				.then(([upcomingRes, completedRes]) => {
					setUpcoming(upcomingRes.data);
					setCompletedToday(completedRes.data)
				})
				.catch(() => {
					setUpcoming([]);
					setCompletedToday([]);
				})
				.finally(() => setIsLoading(false));
		}, [householdIdSelected, refreshHomes, user?.id])
	);

	const openHomeSelector = useCallback(() => sheetRef.current?.present(), []);

	const handleSelectHome = (home: HomeItem) => {
		selectHome(home);
		sheetRef.current?.dismiss();
	};

	const toggleCompleted = () => {
		animateNextLayout();
		setShowCompleted((p) => !p);
	};

	useEffect(() => {
		if (!householdIdSelected) {
			router.replace("/");
		}
	}, [householdIdSelected, router]);

	if (!householdIdSelected) {
		return null;
	}

	const activeHome = households?.find((h) => h.id === householdIdSelected);

	return (
		<View className="flex-1">
			<BottomSheetModalProvider>
				<ScrollView
					className="flex-1"
					contentContainerClassName="px-5 pt-3 pb-12"
					showsVerticalScrollIndicator={false}
					style={{ backgroundColor: BACKGROUND }}
				>
					{/* ── Selector de casa ── */}
					<HouseholdSwitcher
						name={activeHome?.name ?? "Selecciona un hogar"}
						onPress={openHomeSelector}
					/>

					{/* ── Saludo + resumen del hogar ── */}
					<View
						className="mt-5 rounded-[32px] px-6 pb-6 pt-6"
						style={brutalBox({ bg: FILLS.sky, offset: 5 })}
					>
						<Text className="text-base font-nunito-extrabold text-ink">
							{greeting},
						</Text>
						<Text
							className="text-[34px] font-nunito-black leading-[42px] text-ink"
							numberOfLines={2}
							accessibilityRole="header"
						>
							{user?.name}
						</Text>
						<Text className="mt-0.5 text-sm font-nunito-bold capitalize text-ink">
							{todayLabel}
						</Text>

						{!isLoading ? (
							<View className="mt-5 flex-row flex-wrap gap-2">
								<SummaryChip
									tone="sun"
									value={upcoming.length}
									label={upcoming.length === 1 ? "pendiente para ti" : "pendientes para ti"}
								/>
								<SummaryChip
									tone="mint"
									value={completedToday.length}
									label={completedToday.length === 1 ? "hecha hoy en casa" : "hechas hoy en casa"}
								/>
							</View>
						) : null}
					</View>

					{/* ── Próximas tareas ── */}
					<View className="mb-3 mt-8 flex-row items-center justify-between">
						<Text
							className="text-2xl font-nunito-black text-ink"
							accessibilityRole="header"
						>
							Próximas tareas
						</Text>
						<Pressable
							onPress={() => router.push("/tasks")}
							accessibilityRole="link"
							className="min-h-[44px] justify-center px-1"
						>
							<Text className="text-[15px] font-nunito-black text-brand-ink underline">
								Ver todas
							</Text>
						</Pressable>
					</View>

					{isLoading ? (
						<View className="items-center py-10">
							<ActivityIndicator color={BLUE} />
						</View>
					) : upcoming.length === 0 ? (
						<EmptyState
							tone="mint"
							title="¡Buen trabajo!"
							subtitle="No tienes tareas pendientes."
						/>
					) : (
						<View className="gap-3">
							{upcoming.map((task) => (
								<TaskRow
									key={task.id}
									task={task}
									todayKey={todayKey}
									tomorrowKey={tomorrowKey}
								/>
							))}
						</View>
					)}

					{/* ── Completadas hoy (desplegable) ── */}
					{completedToday.length > 0 && (
						<View
							className="mt-5 overflow-hidden rounded-3xl"
							style={brutalBox({ bg: TONES.mint.wash, offset: 0 })}
						>
							<Pressable
								onPress={toggleCompleted}
								accessibilityRole="button"
								accessibilityState={{ expanded: showCompleted }}
								className="min-h-[56px] flex-row items-center gap-3 px-4 py-3"
							>
								<IconTile bg={FILLS.mint} size={32} round>
									<Check size={16} color={INK} strokeWidth={3.5} />
								</IconTile>
								<Text className="flex-1 text-[15px] font-nunito-black text-ink">
									Completadas hoy ({completedToday.length})
								</Text>
								<View
									style={{
										transform: [{ rotate: showCompleted ? "180deg" : "0deg" }],
									}}
								>
									<ChevronDown size={20} color={INK} strokeWidth={2.75} />
								</View>
							</Pressable>

							{showCompleted && (
								<View className="gap-2.5 px-4 pb-4">
									{completedToday.map((task) => (
										<View
											key={task.id}
											className="flex-row items-center gap-3 rounded-2xl px-3 py-2.5"
											style={brutalBox({ offset: 0 })}
										>
											<Check size={16} color={INK} strokeWidth={3} />
											<Text className="flex-1 text-[15px] font-nunito-semibold text-ink-muted line-through">
												{task.task.name}
											</Text>
										</View>
									))}
								</View>
							)}
						</View>
					)}

					{/* ── Mascota del hogar ── */}
					<View className="mt-9">
						<PetDisplay
							points={Number(activeHome?.points ?? 0)}
							hasCompletionsToday={completedToday.length > 0}
							petName={petName}
							homeId={householdIdSelected}
							onNameSaved={setPetName}
						/>
					</View>
				</ScrollView>

				{/* ── Bottom Sheet: selector de casa ── */}
				<BottomSheetModal
					ref={sheetRef}
					enableDynamicSizing
					backdropComponent={SheetBackdrop}
					backgroundStyle={sheetBackgroundStyle}
					handleIndicatorStyle={sheetHandleIndicatorStyle}
				>
					<BottomSheetView className="px-5 pb-10 pt-2">
						<SheetTitle title="Tus hogares" />

						<View className="mb-4 gap-2">
							{homes.map((home) => (
								<HouseholdOption
									key={home.id}
									name={home.name}
									selected={home.id === householdIdSelected}
									onPress={() => handleSelectHome(home)}
								/>
							))}
						</View>

						{/* Acciones: crear / unirse */}
						<View className="gap-1 pt-3" style={{ borderTopWidth: 2, borderTopColor: OUTLINE, borderStyle: "dashed" }}>
							<SheetAction
								tint={BLUE}
								icon={<Plus size={20} color="#fff" strokeWidth={2.75} />}
								label="Crear un hogar"
								onPress={() => {
									sheetRef.current?.dismiss();
									router.push({
										pathname: "/",
										params: {
											initialMode: "create",
										},
									});
								}}
							/>
							<SheetAction
								tint={FILLS.mint}
								icon={<UsersIcon size={20} color={INK} />}
								label="Unirme a un hogar"
								onPress={() => {
									sheetRef.current?.dismiss();
									router.push({
										pathname: "/",
										params: {
											initialMode: "join",
										},
									});
								}}
							/>
						</View>
					</BottomSheetView>
				</BottomSheetModal>
			</BottomSheetModalProvider>
		</View>
	);
}

function SummaryChip({
	tone,
	value,
	label,
}: {
	tone: "sun" | "mint";
	value: number;
	label: string;
}) {
	return (
		<View
			className="flex-row items-center gap-1.5 rounded-xl py-1 pl-1 pr-3"
			style={[brutalBox({ offset: 0 }), hardShadow(2)]}
		>
			<View
				className="h-7 min-w-[28px] items-center justify-center rounded-lg px-1.5"
				style={{ backgroundColor: FILLS[tone], borderWidth: 2, borderColor: OUTLINE }}
			>
				<Text className="text-sm font-nunito-black text-ink">{value}</Text>
			</View>
			<Text className="text-sm font-nunito-extrabold text-ink">{label}</Text>
		</View>
	);
}

function TaskRow({
	task,
	todayKey,
	tomorrowKey,
}: {
	task: HomeOccurrence;
	todayKey: string;
	tomorrowKey: string;
}) {
	const dateLabel = buildDateBadge(
		task.due_date ? String(task.due_date).slice(0, 10) : "",
		todayKey,
		tomorrowKey,
	);
	const fill =
		dateLabel === "Atrasada"
			? FILLS.peach
			: dateLabel === "Hoy"
				? FILLS.sun
				: FILLS.sky;

	return (
		<View
			className="flex-row items-center gap-3 rounded-3xl px-4 py-3.5"
			style={brutalBox({ offset: 4 })}
		>
			<IconTile bg={fill} size={44}>
				<CalendarDays size={20} color={INK} strokeWidth={2.5} />
			</IconTile>
			<View className="flex-1">
				<Text className="text-base font-nunito-extrabold leading-6 text-ink" numberOfLines={2}>
					{task.task.name}
				</Text>
				<View className="mt-0.5 flex-row items-center gap-3">
					<Text className="text-[13px] font-nunito-black text-ink">
						{dateLabel}
					</Text>
					<View className="flex-row items-center gap-1">
						<Clock size={13} color={INK} />
						<Text className="text-[13px] font-nunito-bold text-ink-soft">
							{task.due_time ? task.due_time.slice(0, 5) : "Sin hora"}
						</Text>
					</View>
				</View>
			</View>
		</View>
	);
}
