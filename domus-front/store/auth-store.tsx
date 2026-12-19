import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { z } from "zod";
import { create } from "zustand";

import { type DocumentId, getLegalStatus, type LegalStatus } from "@/api/legal";
import type { Household } from "@/constants/types";
import { resetPushRegistration, unregisterForPushNotificationsAsync } from "@/utils/push-notifications";

import axios from "../api/axios";
import { useHomeStore } from "./home-store";

// ===== Zod Schemas ====

// Mismas reglas que el backend (IsStrongPassword en CreateUserDto y
// ResetPasswordDto): mínimo 8, minúscula, mayúscula, número y símbolo.
const newPasswordSchema = z
	.string()
	.min(8, "La contraseña debe tener al menos 8 caracteres")
	.regex(/[a-z]/, "Debe contener al menos una minúscula")
	.regex(/[A-Z]/, "Debe contener al menos una mayúscula")
	.regex(/[0-9]/, "Debe contener al menos un número")
	.regex(/[^A-Za-z0-9]/, "Debe contener al menos un símbolo");

export const registerSchema = z.object({
	adult_confirmed: z.boolean().refine((value) => value, "Las cuentas son para personas de 18 años o más."),
	name: z
		.string()
		.min(2, "El nombre debe tener al menos 2 caracteres")
		.max(50, "Nombre demasiado largo"),
	paternal_surname: z
		.string()
		.min(2, "El apellido debe tener al menos 2 caracteres")
		.max(50, "Apellido demasiado largo"),
	maternal_surname: z
		.string()
		.max(50, "Apellido demasiado largo")
		.optional()
		.or(z.literal("")),
	email: z.string().email("Correo electrónico inválido").toLowerCase(),
	password: newPasswordSchema,
});

export const loginSchema = z.object({
	email: z.string().email("Correo electrónico inválido").toLowerCase(),
	password: z
		.string()
		.min(8, "La contraseña debe tener al menos 8 caracteres")
		.regex(/[A-Z]/, "Debe contener al menos una mayúscula")
		.regex(/[0-9]/, "Debe contener al menos un número")
		.regex(/^[^\s]+$/, "No debe contener espacios"),
});

export const forgotPasswordSchema = z.object({
	email: z.string().trim().email("Correo electrónico inválido").toLowerCase(),
});

export const resetPasswordSchema = z
	.object({
		code: z.string().regex(/^\d{6}$/, "El código debe tener 6 dígitos"),
		new_password: newPasswordSchema,
		confirm_password: z.string(),
	})
	.refine((data) => data.new_password === data.confirm_password, {
		message: "Las contraseñas no coinciden",
		path: ["confirm_password"],
	});

export type RegisterForm = z.infer<typeof registerSchema>;
export type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;
export type LoginForm = z.infer<typeof loginSchema>;

// ===== Store ====

// Tope de espera para el desregistro del push token al cerrar sesión.
const LOGOUT_UNREGISTER_TIMEOUT_MS = 3000;

interface AuthState {
	pendingDocument: DocumentId | null;
	restoreFailed: boolean;
	clearSession: (message?: string) => Promise<void>;
	applyLegalStatus: (status: LegalStatus) => Promise<void>;
	token: string | null;
	isHydrated: boolean;
	user: {
		id: string;
		email: string;
		name: string;
		paternal_surname: string;
		maternal_surname?: string;
	} | null;
	isLoading: boolean;
	error: string | null;

	loadToken: () => Promise<void>;
	login: (data: LoginForm) => Promise<void>;
	register: (data: RegisterForm) => Promise<void>;
	logout: () => Promise<void>;
	clearError: () => void;
}

interface SessionResponse extends LegalStatus {
	access_token: string;
	refresh_token: string;
	user: NonNullable<AuthState["user"]>;
	households?: Household[];
}

async function persistSession(session: SessionResponse) {
	if (![null, "privacy", "terms"].includes(session.pending_document)) {
		throw new Error("No se pudo verificar la versión de los documentos.");
	}
	await SecureStore.setItemAsync("token", session.access_token);
	await SecureStore.setItemAsync("refresh_token", session.refresh_token);
	await AsyncStorage.setItem("user", JSON.stringify(session.user));
	await useHomeStore.getState().setHouseholds(session.households ?? []);
	return { token: session.access_token, user: session.user, pendingDocument: session.pending_document };
}

export const useAuthStore = create<AuthState>((set, get) => ({
	token: null,
	isHydrated: false,
	user: null,
	isLoading: false,
	error: null,
	pendingDocument: null,
	restoreFailed: false,

	clearSession: async (message) => {
		resetPushRegistration();
		try {
			await Promise.all([
				SecureStore.deleteItemAsync("token"),
				SecureStore.deleteItemAsync("refresh_token"),
				AsyncStorage.removeItem("user"),
				useHomeStore.getState().clearHouseholds(),
			]);
		} finally {
			set({ token: null, user: null, pendingDocument: null, restoreFailed: false, error: message ?? null });
		}
	},

	loadToken: async () => {
		set({ isHydrated: false, restoreFailed: false });
		try {
			const token = await SecureStore.getItemAsync("token");
			if (!token) return;
			const status = await getLegalStatus();
			if (status.pending_document !== null) {
				await get().clearSession("Inicia sesión para revisar los documentos pendientes.");
				return;
			}
			const userRaw = await AsyncStorage.getItem("user");
			if (!userRaw) {
				await get().clearSession();
				return;
			}
			await useHomeStore.getState().loadHouseholds();
			set({ token, user: JSON.parse(userRaw), pendingDocument: null });
		} catch {
			if (await SecureStore.getItemAsync("token")) set({ restoreFailed: true });
		} finally {
			set({ isHydrated: true });
		}
	},

	applyLegalStatus: async ({ pending_document }) => {
		const session = get().token;
		if (pending_document === null) await useHomeStore.getState().refreshHomes();
		if (get().token === session) set({ pendingDocument: pending_document });
	},

	login: async (data) => {
		set({ isLoading: true, error: null });
		try {
			const response = await axios.post<SessionResponse>("/auth/login", data);
			set(await persistSession(response.data));
		} catch (e: any) {
			let message = "Algo salió mal. Inténtalo de nuevo.";

			switch (e.status) {
				case 400:
					message = "Revisa los datos ingresados.";
					break;
				case 401:
					message = "Correo o contraseña incorrectos.";
					break;
				case 429:
					message = "Demasiados intentos. Espera un momento.";
					break;
				case 500:
				case 502:
				case 503:
					message = "Error del servidor. Inténtalo más tarde.";
					break;
			}

			set({ error: message });
		} finally {
			set({ isLoading: false });
		}
	},

	register: async (data) => {
		set({ isLoading: true, error: null });
		try {
			const response = await axios.post<SessionResponse>("/auth/register", data);
			set(await persistSession(response.data));
		} catch (e: any) {
			set({ error: e.message });
		} finally {
			set({ isLoading: false });
		}
	},

	logout: async () => {
		// Desregistrar el push token ANTES de borrar el JWT (la petición va
		// autenticada), para que quien cierra sesión deje de recibir notificaciones
		// en este dispositivo.
		//
		// Pero con un tope de tiempo: sin red, la petición puede quedarse colgada y
		// el usuario no debe quedarse atrapado dentro de la sesión por eso. Si se
		// agota el plazo, el cierre local sigue adelante y el registro huérfano lo
		// retira el backend después (al reasignarse el token en el siguiente login
		// de este dispositivo, o por el cron de dispositivos inactivos).
		if (get().token) {
			await Promise.race([
				unregisterForPushNotificationsAsync(),
				new Promise((resolve) => setTimeout(resolve, LOGOUT_UNREGISTER_TIMEOUT_MS)),
			]);
		}

		// Invalida el refresh token en el servidor para que no pueda reusarse.
		// Mismo tope de tiempo que el desregistro de push: sin red no debe
		// bloquear el cierre de sesión local (el refresh token huérfano
		// simplemente expira solo, y el cron diario lo limpia).
		try {
			await Promise.race([
				axios.post("/auth/logout"),
				new Promise((resolve) =>
					setTimeout(resolve, LOGOUT_UNREGISTER_TIMEOUT_MS),
				),
			]);
		} catch {
			// Falla en silencio: no es crítico para el cierre de sesión local.
		}

		await get().clearSession();
	},

	clearError: () => set({ error: null }),
}));