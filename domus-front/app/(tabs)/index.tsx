import {
	BottomSheetModal,
	BottomSheetModalProvider,
	BottomSheetTextInput,
	BottomSheetView,
} from "@gorhom/bottom-sheet";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { ChevronRight, Home as HomeIcon, KeyRound, Users } from "lucide-react-native";
import { type ReactNode, useCallback, useRef, useState } from "react";
import {
	ActivityIndicator,
	Keyboard,
	ScrollView,
	Text,
	View,
} from "react-native";
import Toast from "react-native-toast-message";

import axios from "@/api/axios";
import { Mascot } from "@/components/mascot/mascot";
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
	FILLS,
	hardShadow,
	INK,
	PLACEHOLDER,
	pressedShift,
	SURFACE,
	type Tone,
	TONE_FILL,
} from "@/constants/colors";
import { useAuthStore } from "@/store/auth-store";
import { useHomeStore } from "@/store/home-store";

type SheetMode = "create" | "join";

export default function SetupHouseholdScreen() {
	const { initialMode } = useLocalSearchParams();
	const router = useRouter();
	const sheetRef = useRef<BottomSheetModal>(null);
	const { user } = useAuthStore();
	const { households, selectHome, refreshHomes } = useHomeStore();

	const [mode, setMode] = useState<SheetMode>(initialMode === "join" ? "join" : "create");
	const [value, setValue] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [inputFocused, setInputFocused] = useState(false);

	const openSheet = useCallback((nextMode: SheetMode) => {
		setMode(nextMode);
		setValue("");
		sheetRef.current?.present();
	}, []);

	const closeSheet = useCallback(() => {
		Keyboard.dismiss();
		sheetRef.current?.dismiss();
	}, []);

	const handleSubmit = async () => {
		const trimmed = value.trim();
		if (!trimmed) {
			Toast.show({
				type: "error",
				text1: mode === "create" ? "Falta el nombre" : "Falta el código",
				text2:
					mode === "create"
						? "Escribe un nombre para tu hogar."
						: "Ingresa el código de invitación.",
			});
			return;
		}

		setIsLoading(true);
		try {
			if (mode === "create") {
				await axios.post("/homes", {
					name: trimmed,
					user,
				});

				Toast.show({
					type: "success",
					text1: "Hogar creado",
				});
			} else {
				await axios.post("/homes/join", {
					invitation_code: trimmed,
					user,
				});

				Toast.show({
					type: "success",
					text1: "Te uniste al hogar",
				});
			}

			const homes = await refreshHomes();

			if (homes.length > 0) {
				await selectHome(homes[homes.length - 1]);
			}

			closeSheet();

			router.replace("/home");
		} catch (e: any) {
			let message = "Ocurrió un error inesperado.";

			if (mode === "join" && e.response?.status === 404) {
				message = "El código no es válido o no existe.";
			} else {
				message =
					e.response?.data?.message ||
					e.message ||
					message;
			}

			Toast.show({
				type: "error",
				text1: "Error",
				text2: message,
			});
		} finally {
			setIsLoading(false);
		}
	};

	const isCreate = mode === "create";

	if (households.length > 0 && !initialMode) return <Redirect href="/home" />;

	if (!user) {
		return (
			<View
				className="flex-1 items-center justify-center"
				style={{ backgroundColor: BACKGROUND }}
			>
				<ActivityIndicator size="large" color={BLUE} />
			</View>
		);
	}

	return (
		<View className="flex-1">
			<BottomSheetModalProvider>
				<ScrollView
					className="flex-1"
					style={{ backgroundColor: BACKGROUND }}
					contentContainerClassName="px-5 pt-6 pb-32"
					showsVerticalScrollIndicator={false}
				>
					{/* Bienvenida con la mascota */}
					<View
						className="items-center rounded-[32px] px-6 pb-7 pt-6"
						style={brutalBox({ bg: TONE_FILL.lilac, offset: 5 })}
					>
						<View className="rounded-3xl" style={[brutalBox({ offset: 0 }), hardShadow(4)]}>
							<Mascot mood="greeting" size={124} />
						</View>
						<Text
							className="mt-4 text-center text-[30px] font-nunito-black leading-9 text-ink"
							accessibilityRole="header"
						>
							Casi listo, {user.name}
						</Text>
						<Text className="mt-2 text-center text-[15px] font-nunito-semibold leading-6 text-ink">
							Para empezar, necesitamos saber si ya tienes un hogar configurado o
							si quieres empezar uno nuevo.
						</Text>
					</View>

					<Text className="mb-3 mt-9 text-2xl font-nunito-black text-ink">
						¿Cómo quieres empezar?
					</Text>

					<View className="gap-3">
						<SetupOption
							tone="blue"
							icon={<HomeIcon size={24} color={SURFACE} strokeWidth={2.5} />}
							iconBg={BLUE}
							title="Crear hogar"
							description="Empieza un nuevo espacio desde cero y conviértete en el administrador."
							onPress={() => openSheet("create")}
						/>
						<SetupOption
							tone="mint"
							icon={<Users size={24} color={INK} strokeWidth={2.5} />}
							iconBg={FILLS.mint}
							title="Unirme a un hogar"
							description="Ingresa con un código de invitación enviado por un miembro de tu familia."
							onPress={() => openSheet("join")}
						/>
					</View>
				</ScrollView>

				<BottomSheetModal
					ref={sheetRef}
					enableDynamicSizing
					backdropComponent={SheetBackdrop}
					backgroundStyle={sheetBackgroundStyle}
					handleIndicatorStyle={sheetHandleIndicatorStyle}
					keyboardBehavior="interactive"
					keyboardBlurBehavior="restore"
					android_keyboardInputMode="adjustPan"
				>
					<BottomSheetView className="px-6 pb-10 pt-2">
						<SheetTitle
							title={isCreate ? "Crear hogar" : "Unirme a un hogar"}
							subtitle={
								isCreate
									? "Elige un nombre para identificar tu hogar."
									: "Ingresa el código que te compartieron."
							}
						/>

						<Text className="mb-2 text-[15px] font-nunito-extrabold text-ink">
							{isCreate ? "Nombre del hogar" : "Código de invitación"}
						</Text>
						<View
							className="h-14 flex-row items-center gap-3 rounded-2xl px-4"
							style={brutalBox({ offset: inputFocused ? 3 : 0, shadowColor: BLUE })}
						>
							{isCreate ? (
								<HomeIcon size={19} color={inputFocused ? BLUE : INK} />
							) : (
								<KeyRound size={19} color={inputFocused ? BLUE : INK} />
							)}
							<BottomSheetTextInput
								value={value}
								onChangeText={setValue}
								placeholder={isCreate ? "Ej. Casa de los Pérez" : "Ej. A1B2C3"}
								placeholderTextColor={PLACEHOLDER}
								autoCapitalize={isCreate ? "words" : "characters"}
								autoCorrect={false}
								autoFocus
								accessibilityLabel={isCreate ? "Nombre del hogar" : "Código de invitación"}
								onFocus={() => setInputFocused(true)}
								onBlur={() => setInputFocused(false)}
								style={{
									flex: 1,
									height: "100%",
									fontFamily: isCreate ? "Nunito_600SemiBold" : "Nunito_800ExtraBold",
									fontSize: 16,
									letterSpacing: isCreate ? 0 : 2,
									color: INK,
								}}
							/>
						</View>

						<Button
							label={isCreate ? "Crear hogar" : "Unirme"}
							onPress={handleSubmit}
							loading={isLoading}
							className="mt-6"
						/>
					</BottomSheetView>
				</BottomSheetModal>
			</BottomSheetModalProvider>
		</View>
	);
}

// Opción de inicio: bloque de color con ícono, título y descripción.
function SetupOption({
	tone,
	icon,
	iconBg,
	title,
	description,
	onPress,
}: {
	tone: Tone;
	icon: ReactNode;
	iconBg: string;
	title: string;
	description: string;
	onPress: () => void;
}) {
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={title}
			accessibilityHint={description}
			className="flex-row items-center gap-4 rounded-[28px] p-5"
			style={({ pressed }) => [
				brutalBox({ bg: SURFACE, offset: 4 }),
				pressedShift(pressed, 4),
			]}
		>
			<IconTile bg={iconBg} size={56}>
				{icon}
			</IconTile>
			<View className="flex-1">
				<View
					className="mb-1 self-start rounded-md px-1.5"
					style={{ backgroundColor: TONE_FILL[tone] }}
				>
					<Text className="text-lg font-nunito-black text-ink">{title}</Text>
				</View>
				<Text className="mt-0.5 text-sm font-nunito-semibold leading-5 text-ink-soft">
					{description}
				</Text>
			</View>
			<ChevronRight size={24} color={INK} strokeWidth={2.75} />
		</Pressable>
	);
}
