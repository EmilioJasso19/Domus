import {
	BottomSheetModal,
	BottomSheetModalProvider,
	BottomSheetView,
} from "@gorhom/bottom-sheet";
import { useRouter } from "expo-router";
import {
	CalendarCheck,
	ChevronRight,
	LogOut,
	SlidersHorizontal,
} from "lucide-react-native";
import React, { useCallback, useRef } from "react";
import { ScrollView, Text, View } from "react-native";

import {
	HouseholdOption,
	HouseholdSwitcher,
} from "@/components/household/household-switcher";
import { Button } from "@/components/ui/button";
import { IconTile } from "@/components/ui/icon-tile";
import { Pressable } from "@/components/ui/pressable";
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
	ERROR,
	hardShadow,
	INK,
	OUTLINE,
	type Tone,
	TONE_FILL,
} from "@/constants/colors";
import { Household } from "@/constants/types";
import { useAuthStore } from "@/store/auth-store";
import { useHomeStore } from "@/store/home-store";

type NavItem = {
	key: string;
	title: string;
	subtitle: string;
	Icon: typeof SlidersHorizontal;
	tone: Tone;
	route: "/task-preferences" | "/availability";
};

const NAV_ITEMS: NavItem[] = [
	{
		key: "preferences",
		title: "Preferencias de tareas",
		subtitle: "Ayuda a mejorar la asignación automática",
		Icon: SlidersHorizontal,
		tone: "sun",
		route: "/task-preferences",
	},
	{
		key: "availability",
		title: "Disponibilidad",
		subtitle: "Define cuándo puedes colaborar en casa",
		Icon: CalendarCheck,
		tone: "mint",
		route: "/availability",
	},
];

export default function ProfileScreen() {
	const router = useRouter();
	const { user, logout } = useAuthStore();
	const { households, householdIdSelected, selectHome } = useHomeStore();
	const sheetRef = useRef<BottomSheetModal>(null);

	const activeHome = households.find((h) => h.id === householdIdSelected);

	const fullName = [user?.name, user?.paternal_surname]
		.filter(Boolean)
		.join(" ");

	const initials = `${user?.name?.[0] ?? ""}${
		user?.paternal_surname?.[0] ?? ""
	}`.toUpperCase();

	const openHomeSelector = useCallback(() => sheetRef.current?.present(), []);

	const handleSelectHome = (home: Household) => {
		selectHome(home);
		sheetRef.current?.dismiss();
	};

	return (
		<View className="flex-1">
			<BottomSheetModalProvider>
				<View className="flex-1" style={{ backgroundColor: BACKGROUND }}>
					<ScrollView
						className="flex-1"
						contentContainerClassName="px-5 pb-32 pt-4"
						showsVerticalScrollIndicator={false}
					>
						{/* ── Avatar + identidad ── */}
						<View
							className="items-center rounded-[32px] px-6 pb-6 pt-7"
							style={brutalBox({ bg: TONE_FILL.peach, offset: 5 })}
						>
							<View
								className="h-24 w-24 items-center justify-center rounded-[28px]"
								style={[
									brutalBox({ bg: BLUE, offset: 0 }),
									hardShadow(4),
									{ transform: [{ rotate: "-5deg" }] },
								]}
								accessibilityElementsHidden
								importantForAccessibility="no-hide-descendants"
							>
								<Text className="text-3xl font-nunito-black text-white">
									{initials || "?"}
								</Text>
							</View>

							<Text
								className="mt-5 text-center text-[26px] font-nunito-black text-ink"
								accessibilityRole="header"
							>
								{fullName || "Tu nombre"}
							</Text>
							<Text className="mt-0.5 text-center text-[15px] font-nunito-bold text-ink">
								{user?.email ?? ""}
							</Text>

							{/* ── Selector de hogar ── */}
							<View className="mt-5">
								<HouseholdSwitcher
									variant="onTint"
									name={activeHome?.name ?? "Selecciona un hogar"}
									onPress={openHomeSelector}
								/>
							</View>
						</View>

						{/* ── Tarjetas de navegación ── */}
						<Text className="mb-3 mt-9 text-2xl font-nunito-black text-ink">
							Cómo colaboras
						</Text>
						<View className="gap-3">
							{NAV_ITEMS.map((item) => {
								return (
									<Pressable
										key={item.key}
										onPress={() => router.push(item.route)}
										accessibilityRole="button"
										accessibilityLabel={item.title}
										accessibilityHint={item.subtitle}
										className="min-h-[80px] flex-row items-center gap-4 rounded-3xl px-4 py-4"
										style={({ pressed }) => [
											brutalBox({ offset: pressed ? 1 : 4 }),
											pressed ? { transform: [{ translateX: 3 }, { translateY: 3 }] } : null,
										]}
									>
										<IconTile bg={TONE_FILL[item.tone]} size={48}>
											<item.Icon size={22} color={INK} strokeWidth={2.5} />
										</IconTile>
										<View
											className="self-stretch"
											style={{ borderLeftWidth: 2, borderColor: OUTLINE, borderStyle: "dashed" }}
										/>
										<View className="min-w-0 flex-1">
											<Text className="text-base font-nunito-black text-ink">
												{item.title}
											</Text>
											<Text
												className="mt-0.5 text-sm font-nunito-semibold text-ink-soft"
												numberOfLines={2}
											>
												{item.subtitle}
											</Text>
										</View>
										<ChevronRight size={22} color={INK} strokeWidth={2.75} />
									</Pressable>
								);
							})}
						</View>

						{/* ── Cerrar sesión ── */}
						<Button
							variant="danger"
							size="md"
							label="Cerrar sesión"
							icon={<LogOut size={20} color={ERROR} />}
							onPress={() => logout()}
							className="mt-10"
						/>
					</ScrollView>
				</View>

				{/* ── Bottom Sheet: selector de hogar ── */}
				<BottomSheetModal
					ref={sheetRef}
					enableDynamicSizing
					backdropComponent={SheetBackdrop}
					backgroundStyle={sheetBackgroundStyle}
					handleIndicatorStyle={sheetHandleIndicatorStyle}
				>
					<BottomSheetView className="px-5 pb-10 pt-2">
						<SheetTitle title="Tus hogares" />

						<View className="gap-2">
							{households.length === 0 ? (
								<Text className="text-base font-nunito-semibold text-ink-soft">
									Aún no perteneces a ningún hogar.
								</Text>
							) : (
								households.map((home) => (
									<HouseholdOption
										key={home.id}
										name={home.name}
										selected={home.id === householdIdSelected}
										onPress={() => handleSelectHome(home)}
									/>
								))
							)}
						</View>
					</BottomSheetView>
				</BottomSheetModal>
			</BottomSheetModalProvider>
		</View>
	);
}
