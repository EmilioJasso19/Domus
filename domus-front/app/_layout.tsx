import "react-native-reanimated";
import "../global.css";

import { Nunito_400Regular, Nunito_500Medium, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black, useFonts } from "@expo-google-fonts/nunito";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { AppState, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from 'react-native-toast-message';

import { getLegalStatus } from "@/api/legal";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { toastConfig } from "@/components/ui/toast-config";
import { BACKGROUND } from "@/constants/colors";
import { useAuthStore } from "@/store/auth-store";
import { registerForPushNotificationsAsync } from "@/utils/push-notifications";

SplashScreen.preventAutoHideAsync();


function RootLayoutNav() {
	const { token, pendingDocument, loadToken, isHydrated, restoreFailed, clearSession } = useAuthStore();
	const hasAccess = Boolean(token) && pendingDocument === null;

	useEffect(() => {
		void loadToken();
	}, [loadToken]);

	// Con sesión iniciada, registramos el token de push del dispositivo. Si el
	// usuario deniega permisos, el helper omite el registro sin bloquear.
	useEffect(() => {
		if (!hasAccess) return;

		// Al arrancar con sesión (y al iniciar sesión).
		registerForPushNotificationsAsync();

		let active = true;
		const subscription = AppState.addEventListener("change", async (state) => {
			if (state !== "active") return;
			try {
				const status = await getLegalStatus();
				if (!active) return;
				if (status.pending_document !== null) {
					await clearSession("Inicia sesión para revisar los documentos pendientes.");
				} else {
					await registerForPushNotificationsAsync();
				}
			} catch {
				// La API vuelve a verificar la versión en cada operación del hogar.
			}
		});

		return () => {
			active = false;
			subscription.remove();
		};
	}, [hasAccess, clearSession]);

	if (!isHydrated) return null;
	if (restoreFailed) {
		return (
			<SafeAreaView className="flex-1 justify-center px-6">
				<View className="gap-3">
					<Notice message="No pudimos verificar tu sesión. Revisa tu conexión para continuar." />
					<Button label="Reintentar" onPress={loadToken} />
					<Button label="Volver al inicio de sesión" variant="ghost" onPress={() => clearSession()} />
				</View>
			</SafeAreaView>
		);
	}

	return (
		// <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
		<KeyboardProvider>
			<GestureHandlerRootView className="flex-1">
				<SafeAreaView className="flex-1" style={{ backgroundColor: BACKGROUND }}>
					<Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: BACKGROUND } }}>
						<Stack.Protected guard={!token}>
							<Stack.Screen name="(auth)" />
						</Stack.Protected>
						<Stack.Protected guard={Boolean(token) && pendingDocument !== null}>
							<Stack.Screen name="legal-review" />
						</Stack.Protected>
						<Stack.Protected guard={hasAccess}>
							<Stack.Screen name="(tabs)" />
							<Stack.Screen name="(profile)" />
							<Stack.Screen name="tasks" />
						</Stack.Protected>
					</Stack>
					<StatusBar style="dark" />
					<Toast config={toastConfig} />
				</SafeAreaView>
			</GestureHandlerRootView>
		</KeyboardProvider>
		// </ThemeProvider>
	);
}

export default function RootLayout() {
	const [loaded] = useFonts({
		Nunito_400Regular,
		Nunito_500Medium,
		Nunito_600SemiBold,
		Nunito_700Bold,
		Nunito_800ExtraBold,
		Nunito_900Black,
	});

	useEffect(() => {
		if (loaded) SplashScreen.hideAsync();
	}, [loaded]);

	if (!loaded) return null;
	return <RootLayoutNav />;
}
