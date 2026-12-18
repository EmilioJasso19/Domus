import DateTimePicker from "@react-native-community/datetimepicker";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
	Calendar as CalendarIcon,
	CheckCircle2,
	ChevronDown,
	Clock,
	Sparkles,
	X,
} from "lucide-react-native";
import React, { useEffect, useMemo, useState } from "react";
import {
	ActivityIndicator,
	Platform,
	ScrollView,
	Switch,
	Text,
	TextInput,
	UIManager,
	View,
} from "react-native";
import { Calendar } from "react-native-calendars";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import axios from "@/api/axios";
import {
	assignOccurrenceToUser,
	EFFORT_LABELS,
	eligibleResponsibles,
	getTaskOccurrence,
} from "@/api/tasks";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field-label";
import { Notice } from "@/components/ui/notice";
import { Pressable } from "@/components/ui/pressable";
import { ScreenHeader } from "@/components/ui/screen-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
	BACKGROUND,
	BLUE,
	brutalBox,
	FILLS,
	INK,
	INK_MUTED,
	OUTLINE,
	PLACEHOLDER,
	pressedShift,
	SELECTED,
	SURFACE,
} from "@/constants/colors";
import { useHomeStore } from "@/store/home-store";
import { getLocalTimeZone } from "@/utils";
import { animateNextLayout } from "@/utils/motion";

if (
	Platform.OS === "android" &&
	UIManager.setLayoutAnimationEnabledExperimental
) {
	UIManager.setLayoutAnimationEnabledExperimental(true);
}

type Frequency = "once" | "daily" | "weekly" | "monthly";

type Member = {
	user_id: string;
	name: string;
	paternal_surname: string;
	maternal_surname?: string;
	role: string;
};

// "auto" representa el responsable Automático (responsible_id: null al enviar)
type ResponsibleSelection = "auto" | string;

const FREQUENCIES: { key: Frequency; label: string }[] = [
	{ key: "once", label: "Una vez" },
	{ key: "daily", label: "Diario" },
	{ key: "weekly", label: "Semanal" },
	{ key: "monthly", label: "Mensual" },
];

const EFFORT_LEVELS: { value: number; label: string }[] = [1, 2, 3, 4, 5].map(
	(value) => ({ value, label: EFFORT_LABELS[value] }),
);


// "HH:MM:SS" -> Date (today at that time), for prefilling the time picker in edit mode.
function timeStringToDate(time: string): Date {
	const [h, m, s] = time.split(":").map(Number);
	const d = new Date();
	d.setHours(h ?? 0, m ?? 0, s ?? 0, 0);
	return d;
}

export default function CreateTask() {
	const router = useRouter();
	const { householdIdSelected } = useHomeStore();

	// Editing an existing occurrence: route is /tasks/create?id=<occurrenceId>.
	const { id: editId } = useLocalSearchParams<{ id?: string }>();
	const isEditing = !!editId;

	const [name, setName] = useState("");
	const [description, setDescription] = useState("");
	const [nameFocused, setNameFocused] = useState(false);
	const [descFocused, setDescFocused] = useState(false);
	const [dueDate, setDueDate] = useState<string>(""); // YYYY-MM-DD
	const [dueTime, setDueTime] = useState<Date | null>(null);
	const [frequency, setFrequency] = useState<Frequency>("once");
	const [responsible, setResponsible] = useState<ResponsibleSelection>("auto");
	const [physicalEffort, setPhysicalEffort] = useState<number>(3);
	// "Solo miembros": los OWNER no pueden ser responsables. Nuevas tareas: true.
	const [membersOnly, setMembersOnly] = useState(true);
	// Tracks the originally-loaded values so edit mode only fires the calls it needs.
	const [editTaskId, setEditTaskId] = useState<string | null>(null);
	const [initialResponsible, setInitialResponsible] =
		useState<ResponsibleSelection>("auto");

	const [members, setMembers] = useState<Member[]>([]);
	const [showCalendar, setShowCalendar] = useState(false);
	const [showTimePicker, setShowTimePicker] = useState(false);
	const [showMore, setShowMore] = useState(true);
	const [isLoadingTask, setIsLoadingTask] = useState(isEditing);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);

	useEffect(() => {
		if (!householdIdSelected) return;
		axios
			.get(`/homes/members/${householdIdSelected}`)
			.then((res) => {
				setMembers(res.data)
			})
			.catch(() => setMembers([]));
	}, [householdIdSelected]);

	// Sin ningún MEMBER (p.ej. solo el propietario) el switch no aplica: se
	// oculta y se envía members_only: false.
	const hasMember = members.some((m) => m.role === "MEMBER");
	const isSolo = members.length === 1;
	const effectiveMembersOnly = membersOnly && hasMember;
	const pickableMembers = useMemo(
		() => eligibleResponsibles(members, effectiveMembersOnly),
		[members, effectiveMembersOnly],
	);

	// Hogar unipersonal (solo al crear): preselecciona al único usuario.
	useEffect(() => {
		if (isEditing || !isSolo) return;
		setResponsible(members[0].user_id);
	}, [isEditing, isSolo, members]);

	// Si el responsable elegido deja de ser elegible al activar el switch, vuelve a Automático.
	// Se espera a que carguen los miembros para no borrar el prefill al editar.
	useEffect(() => {
		if (responsible === "auto" || members.length === 0) return;
		if (!pickableMembers.some((m) => m.user_id === responsible)) {
			setResponsible("auto");
		}
	}, [members.length, pickableMembers, responsible]);

	// Prefill the form when editing an existing occurrence.
	useEffect(() => {
		if (!editId) return;
		let active = true;
		setIsLoadingTask(true);
		getTaskOccurrence(editId)
			.then((task) => {
				if (!active) return;
				setName(task.name);
				setDescription(task.description ?? "");
				setDueDate(task.due_date.slice(0, 10));
				setDueTime(task.due_time ? timeStringToDate(task.due_time) : null);
				setFrequency(task.frequency_type);
				setPhysicalEffort(task.physical_effort);
				setMembersOnly(task.members_only);
				setEditTaskId(task.task_id);
				const initial = task.responsible_id ?? "auto";
				setResponsible(initial);
				setInitialResponsible(initial);
			})
			.catch(() =>
				setSubmitError("No pudimos cargar la tarea para editar."),
			)
			.finally(() => active && setIsLoadingTask(false));
		return () => {
			active = false;
		};
	}, [editId]);

	const toggleCalendar = () => {
		animateNextLayout();
		setShowCalendar((p) => !p);
	};
	const toggleMore = () => {
		animateNextLayout();
		setShowMore((p) => !p);
	};

	const displayDate = dueDate
		? dueDate.split("-").reverse().join("/")
		: "dd/mm/yyyy";

	const displayTime = dueTime
		? dueTime.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })
		: null;

	// 24h "HH:MM" for the API (the backend validates ^([01]\d|2[0-3]):[0-5]\d$).
	const payloadTime = dueTime
		? `${String(dueTime.getHours()).padStart(2, "0")}:${String(
			dueTime.getMinutes(),
		).padStart(2, "0")}`
		: undefined;

	const initials = (m: Member) =>
		`${m.name[0] ?? ""}${m.paternal_surname[0] ?? ""}`.toUpperCase();

	const handleSubmit = async () => {
		if (!name.trim() || !dueDate) return;
		setIsSubmitting(true);
		setSubmitError(null);

		try {
			if (isEditing && editId && editTaskId) {
				// Template fields live on the task; date/time live on the occurrence.
				await axios.patch(`/tasks/${editTaskId}`, {
					name: name.trim(),
					description: description.trim() || undefined,
					physical_effort: physicalEffort,
					frequency_type: frequency,
					members_only: effectiveMembersOnly,
				});
				await axios.patch(`/task-occurrences/${editId}`, {
					due_date: dueDate,
					due_time: payloadTime ?? null,
				});
				// Manual responsible changes go through the assign endpoint.
				if (responsible !== "auto" && responsible !== initialResponsible) {
					await assignOccurrenceToUser(editId, responsible);
				}
			} else {
				await axios.post("/tasks", {
					name: name.trim(),
					description: description.trim() || undefined,
					home_id: householdIdSelected,
					responsible_id: responsible === "auto" ? null : responsible,
					due_date: dueDate,
					due_time: payloadTime,
					frequency_type: frequency,
					physical_effort: physicalEffort,
					members_only: effectiveMembersOnly,
				});
			}
			router.back();
		} catch {
			setSubmitError(
				isEditing
					? "Error al guardar los cambios. Inténtalo de nuevo."
					: "Error al crear la tarea. Por favor, inténtalo de nuevo.",
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	const canSubmit = !isSubmitting && Boolean(name.trim()) && Boolean(dueDate);
	const memberIndex = (userId: string) =>
		Math.max(0, members.findIndex((m) => m.user_id === userId));

	return (
		<KeyboardAwareScrollView
			className="flex-1"
			style={{ backgroundColor: BACKGROUND }}
		>
			{/* ── Header propio ── */}
			<ScreenHeader
				title={isEditing ? "Editar tarea" : "Nueva tarea"}
				onBack={() => router.back()}
			/>

			{submitError && <Notice message={submitError} className="mx-5 mb-2 mt-2" />}

			{isLoadingTask ? (
				<View className="flex-1 items-center justify-center py-16">
					<ActivityIndicator color={BLUE} />
				</View>
			) : (
				<>
					<ScrollView
						className="flex-1"
						contentContainerClassName="px-5 pb-8 pt-3"
						keyboardShouldPersistTaps="handled"
						showsVerticalScrollIndicator={false}
					>
						{/* ── Nombre + fecha: lo esencial, en un bloque ── */}
						<View
							className="rounded-[28px] p-5"
							style={brutalBox({ bg: FILLS.sky, offset: 5 })}
						>
							<Text className="mb-1 text-[15px] font-nunito-extrabold text-ink">
								¿Qué hay que hacer?
							</Text>
							<TextInput
								value={name}
								onChangeText={setName}
								placeholder="Ej. Sacar la basura"
								placeholderTextColor={PLACEHOLDER}
								accessibilityLabel="Nombre de la tarea"
								onFocus={() => setNameFocused(true)}
								onBlur={() => setNameFocused(false)}
								className="rounded-2xl px-4 py-3 text-2xl font-nunito-black text-ink"
								style={brutalBox({ offset: nameFocused ? 3 : 0 })}
							/>

							{/* Fecha límite */}
							<FieldLabel className="mt-5">Fecha límite</FieldLabel>
							<Pressable
								onPress={toggleCalendar}
								accessibilityRole="button"
								accessibilityLabel={`Fecha límite: ${dueDate ? displayDate : "sin elegir"}`}
								accessibilityState={{ expanded: showCalendar }}
								className="h-14 flex-row items-center rounded-2xl px-4"
								style={({ pressed }) => [brutalBox({ offset: 3 }), pressedShift(pressed, 3)]}
							>
								<CalendarIcon size={19} color={INK} strokeWidth={2.5} />
								<Text
									className={`ml-3 flex-1 text-base ${dueDate ? "font-nunito-bold text-ink" : "font-nunito-semibold text-ink-muted"
										}`}
								>
									{displayDate}
								</Text>
								<View style={{ transform: [{ rotate: showCalendar ? "180deg" : "0deg" }] }}>
									<ChevronDown size={18} color={INK} strokeWidth={2.75} />
								</View>
							</Pressable>

							{showCalendar && (
								<View
									className="mt-3 overflow-hidden rounded-3xl"
									style={brutalBox({ offset: 0 })}
								>
									<Calendar
										onDayPress={(day) => {
											setDueDate(day.dateString);
											toggleCalendar();
										}}
										markedDates={
											dueDate
												? { [dueDate]: { selected: true, selectedColor: BLUE } }
												: {}
										}
										minDate={new Date().toLocaleDateString("en-CA", {
											timeZone: getLocalTimeZone(),
										})}
										theme={{
											todayTextColor: BLUE,
											selectedDayBackgroundColor: BLUE,
											arrowColor: BLUE,
											dayTextColor: INK,
											monthTextColor: INK,
											textSectionTitleColor: INK_MUTED,
											textDayFontFamily: "Nunito_600SemiBold",
											textMonthFontFamily: "Nunito_800ExtraBold",
											textDayHeaderFontFamily: "Nunito_700Bold",
										}}
									/>
								</View>
							)}

							{/* ── Hora límite (opcional) ── */}
							<View className="mt-3 flex-row items-center gap-1">
								<Pressable
									onPress={() => setShowTimePicker(true)}
									accessibilityRole="button"
									accessibilityLabel={displayTime ? `Hora: ${displayTime}. Cambiar hora` : "Agregar hora (opcional)"}
									className="min-h-[40px] flex-row items-center gap-2 self-start rounded-xl px-3.5"
									style={({ pressed }) => [brutalBox({ bg: displayTime ? SELECTED : SURFACE, offset: 2 }), pressedShift(pressed, 2)]}
								>
									<Clock size={16} color={INK} strokeWidth={2.5} />
									<Text className="text-sm font-nunito-black text-ink">
										{displayTime ? `Hora: ${displayTime}` : "Agregar hora (opcional)"}
									</Text>
								</Pressable>
								{displayTime && (
									<Pressable
										onPress={() => setDueTime(null)}
										accessibilityRole="button"
										accessibilityLabel="Quitar hora"
										className="h-10 w-10 items-center justify-center rounded-full"
									>
										<X size={18} color={INK} strokeWidth={2.75} />
									</Pressable>
								)}
							</View>

							{showTimePicker && (
								<DateTimePicker
									value={dueTime ?? new Date()}
									mode="time"
									is24Hour
									display={Platform.OS === "ios" ? "spinner" : "default"}
									onChange={(event, selected) => {
										setShowTimePicker(Platform.OS === "ios"); // Android cierra solo
										if (event.type === "set" && selected) setDueTime(selected);
									}}
								/>
							)}
						</View>

						{/* ── Frecuencia (segmented control) ── */}
						<FieldLabel className="mt-6">Frecuencia</FieldLabel>
						<SegmentedControl
							accessibilityLabel="Frecuencia"
							value={frequency}
							onChange={setFrequency}
							options={FREQUENCIES}
						/>

						{/* ── Más opciones (acordeón) ── */}
						<Pressable
							onPress={toggleMore}
							accessibilityRole="button"
							accessibilityState={{ expanded: showMore }}
							className="mt-8 min-h-[48px] flex-row items-center justify-between"
							style={{ borderTopWidth: 2, borderTopColor: OUTLINE, borderStyle: "dashed", paddingTop: 16 }}
						>
							<Text className="text-xl font-nunito-black text-ink">
								Más opciones
							</Text>
							<View
								className="h-9 w-9 items-center justify-center rounded-xl"
								style={[
									brutalBox({ offset: 0 }),
									{ transform: [{ rotate: showMore ? "180deg" : "0deg" }] },
								]}
							>
								<ChevronDown size={18} color={INK} strokeWidth={2.75} />
							</View>
						</Pressable>

						{showMore && (
							<View className="mt-4">
								{/* Solo miembros (oculto si el hogar no tiene ningún MEMBER) */}
								{hasMember && (
									<Pressable
										onPress={() => setMembersOnly((p) => !p)}
										accessibilityRole="switch"
										accessibilityState={{ checked: membersOnly }}
										className="mb-6 flex-row items-center rounded-2xl px-4 py-3.5"
										style={brutalBox({ offset: 3 })}
									>
										<View className="mr-3 flex-1">
											<Text className="text-[15px] font-nunito-extrabold text-ink">
												Solo miembros
											</Text>
											<Text className="mt-0.5 text-sm font-nunito-semibold text-ink-soft">
												Los propietarios no serán asignados
											</Text>
										</View>
										<Switch
											value={membersOnly}
											onValueChange={setMembersOnly}
											trackColor={{ false: "#B3B0A8", true: BLUE }}
											thumbColor="#FFFFFF"
											ios_backgroundColor="#B3B0A8"
										/>
									</Pressable>
								)}

								{/* Responsable */}
								<FieldLabel>Responsable</FieldLabel>
								<ScrollView
									horizontal
									showsHorizontalScrollIndicator={false}
									contentContainerClassName="gap-3 pr-2"
								>
									{/* Automático */}
									<ResponsibleChip
										label="Automático"
										selected={responsible === "auto"}
										onPress={() => setResponsible("auto")}
									>
										<View
											className="h-14 w-14 items-center justify-center rounded-full"
											style={brutalBox({ bg: BLUE, offset: responsible === "auto" ? 4 : 0 })}
										>
											<Sparkles size={22} color="#fff" />
										</View>
									</ResponsibleChip>

									{/* Miembros elegibles según "Solo miembros" */}
									{pickableMembers.map((m) => {
										const active = responsible === m.user_id;
										return (
											<ResponsibleChip
												key={m.user_id}
												label={m.name}
												selected={active}
												onPress={() => setResponsible(m.user_id)}
											>
												<Avatar
													initials={initials(m)}
													colorIndex={memberIndex(m.user_id)}
													size={56}
													selected={active}
												/>
											</ResponsibleChip>
										);
									})}
								</ScrollView>

								{/* Esfuerzo físico */}
								<FieldLabel className="mt-6">Esfuerzo físico</FieldLabel>
								<View className="flex-row flex-wrap gap-2">
									{EFFORT_LEVELS.map((level) => {
										const active = physicalEffort === level.value;
										return (
											<Pressable
												key={level.value}
												onPress={() => setPhysicalEffort(level.value)}
												accessibilityRole="button"
												accessibilityState={{ selected: active }}
												className="min-h-[44px] flex-row items-center justify-center gap-1.5 rounded-xl px-3.5"
												style={[
													brutalBox({ bg: active ? SELECTED : SURFACE, offset: active ? 0 : 3 }),
													active ? { transform: [{ translateX: 2 }, { translateY: 2 }] } : null,
												]}
											>
												<EffortDots value={level.value} active={active} />
												<Text
													className={`text-sm ${active ? "font-nunito-black" : "font-nunito-bold"}`}
													style={{ color: INK }}
												>
													{level.label}
												</Text>
											</Pressable>
										);
									})}
								</View>

								{/* Descripción */}
								<FieldLabel className="mt-6" hint="(opcional)">Descripción</FieldLabel>
								<TextInput
									value={description}
									onChangeText={setDescription}
									placeholder="Agrega detalles opcionales..."
									placeholderTextColor={PLACEHOLDER}
									accessibilityLabel="Descripción"
									multiline
									numberOfLines={4}
									textAlignVertical="top"
									onFocus={() => setDescFocused(true)}
									onBlur={() => setDescFocused(false)}
									className="min-h-[110px] rounded-2xl px-4 py-3 text-base font-nunito-semibold text-ink"
									style={brutalBox({ offset: descFocused ? 3 : 0, shadowColor: BLUE })}
								/>
							</View>
						)}
					</ScrollView>

					{/* ── CTA fijo abajo ── */}
					<View className="px-5 pb-10 pt-3" style={{ backgroundColor: BACKGROUND }}>
						<Button
							label={isEditing ? "Guardar cambios" : "Crear tarea"}
							onPress={handleSubmit}
							loading={isSubmitting}
							disabled={!canSubmit}
							icon={<CheckCircle2 size={20} color={canSubmit ? "#fff" : INK_MUTED} />}
						/>
						{!name.trim() || !dueDate ? (
							<Text className="mt-2 text-center text-[13px] font-nunito-semibold text-ink-muted">
								Escribe un nombre y elige una fecha para continuar.
							</Text>
						) : null}
					</View>
				</>
			)}
		</KeyboardAwareScrollView>
	);
}

function ResponsibleChip({
	label,
	selected,
	onPress,
	children,
}: {
	label: string;
	selected: boolean;
	onPress: () => void;
	children: React.ReactNode;
}) {
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="radio"
			accessibilityState={{ selected, checked: selected }}
			accessibilityLabel={`Responsable: ${label}`}
			className="w-[72px] items-center"
		>
			{children}
			<Text
				className={`mt-2 text-[13px] ${selected ? "font-nunito-black text-ink" : "font-nunito-bold text-ink-soft"}`}
				numberOfLines={1}
			>
				{label}
			</Text>
		</Pressable>
	);
}

// Puntos de intensidad (1–5) como pista visual del esfuerzo.
function EffortDots({ value, active }: { value: number; active: boolean }) {
	return (
		<View className="flex-row gap-0.5" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
			{[1, 2, 3, 4, 5].map((i) => (
				<View
					key={i}
					className="h-1.5 w-1.5 rounded-full"
					style={{
						backgroundColor: i <= value ? INK : "#C9C6BD",
					}}
				/>
			))}
		</View>
	);
}
