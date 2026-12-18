import * as Haptics from "expo-haptics";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import {
	ArrowLeftRight,
	Calendar as CalendarIcon,
	CheckCircle2,
	Clock,
	Dumbbell,
	EllipsisVertical,
	Pencil,
	Repeat,
	Trash2,
	Users,
	X,
} from "lucide-react-native";
import React, { useCallback, useMemo, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	Modal,
	ScrollView,
	Text,
	View,
} from "react-native";
import Toast from "react-native-toast-message";

import { getHomeMembers } from "@/api/homes";
import {
	type ApiTask,
	assignOccurrenceToUser,
	deleteTaskOccurrence,
	EFFORT_LABELS,
	eligibleResponsibles,
	getTaskOccurrence,
	type TaskFrequency,
	toggleTaskCompletion,
} from "@/api/tasks";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { IconTile } from "@/components/ui/icon-tile";
import { Pressable } from "@/components/ui/pressable";
import { HeaderIconButton, ScreenHeader } from "@/components/ui/screen-header";
import {
	BACKDROP,
	BACKGROUND,
	BLUE,
	brutalBox,
	ERROR,
	FILLS,
	hardShadow,
	INK,
	MUTED_OUTLINE,
	OUTLINE,
	pressedShift,
	SURFACE,
	type Tone,
	TONE_FILL,
	TONES,
} from "@/constants/colors";
import { HouseholdMember } from "@/constants/types";
import { useHomeStore } from "@/store/home-store";


const FREQUENCY_LABELS: Record<TaskFrequency, string> = {
	once: "Una vez",
	daily: "Diario",
	weekly: "Semanal",
	monthly: "Mensual",
};

const MONTHS_ES = [
	"Enero",
	"Febrero",
	"Marzo",
	"Abril",
	"Mayo",
	"Junio",
	"Julio",
	"Agosto",
	"Septiembre",
	"Octubre",
	"Noviembre",
	"Diciembre",
];

// "2026-06-12" -> "12 Junio 2026"
function formatLongDate(dueDate: string): string {
	const [y, m, d] = dueDate.slice(0, 10).split("-").map(Number);
	if (!y || !m || !d) return dueDate;
	return `${d} ${MONTHS_ES[m - 1]} ${y}`;
}

// "18:00:00" -> "6:00 PM"
function formatTime12(time: string): string {
	const [h, m] = time.split(":").map(Number);
	const period = h >= 12 ? "PM" : "AM";
	const hour12 = h % 12 === 0 ? 12 : h % 12;
	return `${hour12}:${String(m ?? 0).padStart(2, "0")} ${period}`;
}

function formatCompletedAt(iso: string): string {
	const date = new Date(iso);
	return date.toLocaleString("es-MX", {
		day: "numeric",
		month: "long",
		year: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});
}

function memberFullName(m: HouseholdMember): string {
	return `${m.name} ${m.paternal_surname}`.trim();
}

function memberInitials(m: HouseholdMember): string {
	return `${m.name?.[0] ?? ""}${m.paternal_surname?.[0] ?? ""}`.toUpperCase();
}

export default function TaskDetailScreen() {
	const router = useRouter();
	const { id } = useLocalSearchParams<{ id: string }>();
	const { householdIdSelected } = useHomeStore();

	const [task, setTask] = useState<ApiTask | null>(null);
	const [members, setMembers] = useState<HouseholdMember[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [isToggling, setIsToggling] = useState(false);

	const [menuOpen, setMenuOpen] = useState(false);
	const [reassignOpen, setReassignOpen] = useState(false);
	const [isReassigning, setIsReassigning] = useState(false);

	const loadData = useCallback(async () => {
		if (!id) return;
		setIsLoading(true);
		setError(null);
		const [taskResult, membersResult] = await Promise.allSettled([
			getTaskOccurrence(id),
			householdIdSelected
				? getHomeMembers(householdIdSelected)
				: Promise.resolve([] as HouseholdMember[]),
		]);

		if (taskResult.status === "fulfilled") {
			setTask(taskResult.value);
		} else {
			setError("No pudimos cargar la tarea.");
		}
		setMembers(
			membersResult.status === "fulfilled" ? membersResult.value : [],
		);
		setIsLoading(false);
	}, [id, householdIdSelected]);

	useFocusEffect(
		useCallback(() => {
			loadData();
		}, [loadData]),
	);

	// Candidatos del selector de reasignación: respeta members_only de la plantilla.
	const reassignCandidates = useMemo(
		() => eligibleResponsibles(members, task?.members_only ?? false),
		[members, task?.members_only],
	);

	const responsible = useMemo(
		() =>
			task?.responsible_id
				? members.find((m) => m.user_id === task.responsible_id) ?? null
				: null,
		[task?.responsible_id, members],
	);

	const handleToggle = useCallback(async () => {
		if (!id || isToggling) return;
		setIsToggling(true);
		try {
			const updated = await toggleTaskCompletion(id);
			setTask(updated);
		} catch (err: any) {
			Toast.show({
				type: "error",
				text1: "No se pudo actualizar la tarea",
				text2:
					err?.response?.data?.message ??
					"Solo el responsable puede completarla.",
			});
		} finally {
			setIsToggling(false);
		}
	}, [id, isToggling]);

	const handleReassign = useCallback(
		async (userId: string) => {
			if (!id) return;
			setIsReassigning(true);
			try {
				await assignOccurrenceToUser(id, userId);
				setReassignOpen(false);
				await loadData();
				Toast.show({ type: "success", text1: "Responsable actualizado" });
			} catch (err: any) {
				Toast.show({
					type: "error",
					text1: "No se pudo reasignar",
					text2:
						err?.response?.data?.message ?? "Ocurrió un error inesperado.",
				});
			} finally {
				setIsReassigning(false);
			}
		},
		[id, loadData],
	);

	const handleEdit = useCallback(() => {
		setMenuOpen(false);
		router.push(`/tasks/create?id=${id}`);
	}, [id, router]);

	const handleDelete = useCallback(() => {
		setMenuOpen(false);
		Alert.alert(
			"Eliminar tarea",
			"¿Seguro que quieres eliminar esta tarea? Esta acción no se puede deshacer.",
			[
				{ text: "Cancelar", style: "cancel" },
				{
					text: "Eliminar",
					style: "destructive",
					onPress: async () => {
						try {
							await deleteTaskOccurrence(id);
							router.back();
						} catch (err: any) {
							Toast.show({
								type: "error",
								text1: "No se pudo eliminar la tarea",
								text2:
									err?.response?.data?.message ??
									"Ocurrió un error inesperado.",
							});
						}
					},
				},
			],
		);
	}, [id, router]);

	const memberIndex = (userId: string) =>
		Math.max(0, members.findIndex((m) => m.user_id === userId));

	const statusFill = task?.is_completed ? FILLS.mint : FILLS.sky;

	return (
		<View className="flex-1" style={{ backgroundColor: BACKGROUND }}>
			{/* ── Header ── */}
			<ScreenHeader
				title="Detalle de tarea"
				onBack={() => router.back()}
				right={
					<HeaderIconButton
						onPress={() => setMenuOpen(true)}
						disabled={!task}
						accessibilityLabel="Más opciones"
					>
						<EllipsisVertical size={22} color={INK} />
					</HeaderIconButton>
				}
			/>

			{isLoading ? (
				<View className="flex-1 items-center justify-center">
					<ActivityIndicator color={BLUE} />
				</View>
			) : error || !task ? (
				<View className="flex-1 justify-center px-5">
					<View
						className="items-center rounded-[28px] px-8 py-9"
						style={brutalBox({ bg: TONES.peach.wash, offset: 0 })}
					>
						<Text className="text-center text-[15px] font-nunito-semibold leading-6 text-ink">
							{error ?? "Tarea no encontrada."}
						</Text>
						<Button
							size="md"
							variant="secondary"
							label="Reintentar"
							onPress={loadData}
							className="mt-5"
						/>
					</View>
				</View>
			) : (
				<>
					<ScrollView
						className="flex-1"
						contentContainerClassName="px-5 pb-8 pt-3"
						showsVerticalScrollIndicator={false}
					>
						{/* ── Bloque principal: estado, nombre, descripción ── */}
						<View
							className="rounded-[32px] p-6"
							style={brutalBox({ bg: statusFill, offset: 5 })}
						>
							<View className="flex-row flex-wrap items-center gap-2">
								<StatusBadge completed={task.is_completed} />
								{task.members_only ? (
									<View
										className="flex-row items-center gap-1.5 rounded-lg px-2.5 py-1"
										style={brutalBox({ offset: 0 })}
									>
										<Users size={14} color={INK} />
										<Text className="text-sm font-nunito-extrabold text-ink">
											Solo miembros
										</Text>
									</View>
								) : null}
							</View>

							<Text
								className="mt-4 text-[30px] font-nunito-black leading-9 text-ink"
								accessibilityRole="header"
							>
								{task.name}
							</Text>

							{task.description ? (
								<Text className="mt-2 text-base font-nunito-semibold leading-6 text-ink">
									{task.description}
								</Text>
							) : null}

							{/* ── Completion info ── */}
							{task.completed_at ? (
								<View className="mt-4 flex-row items-center gap-2">
									<CheckCircle2 size={18} color={INK} />
									<Text className="flex-1 text-sm font-nunito-extrabold text-ink">
										Completada el {formatCompletedAt(task.completed_at)}
									</Text>
								</View>
							) : null}
						</View>

						{/* ── Responsible ── */}
						<View
							className="mt-5 flex-row items-center rounded-3xl px-4 py-4"
							style={brutalBox({ offset: 4 })}
						>
							{responsible ? (
								<Avatar
									initials={memberInitials(responsible)}
									colorIndex={memberIndex(responsible.user_id)}
									size={48}
								/>
							) : (
								<View
									className="h-12 w-12 items-center justify-center rounded-full"
									style={{ borderWidth: 2, borderStyle: "dashed", borderColor: MUTED_OUTLINE }}
								>
									<Text className="text-base font-nunito-bold text-ink-muted">?</Text>
								</View>
							)}
							<View className="ml-3 flex-1">
								<CardLabel>Responsable</CardLabel>
								<Text className="mt-0.5 text-lg font-nunito-extrabold text-ink" numberOfLines={1}>
									{responsible
										? memberFullName(responsible)
										: "Sin asignar"}
								</Text>
							</View>
							<Pressable
								onPress={() => setReassignOpen(true)}
								hitSlop={4}
								accessibilityRole="button"
								accessibilityLabel="Reasignar responsable"
								className="h-11 flex-row items-center gap-1.5 rounded-xl px-3"
								style={({ pressed }) => [brutalBox({ bg: FILLS.sun, offset: 3 }), pressedShift(pressed, 3)]}
							>
								<ArrowLeftRight size={16} color={INK} strokeWidth={2.5} />
								<Text className="text-sm font-nunito-black text-ink">
									Cambiar
								</Text>
							</Pressable>
						</View>

						{/* ── Datos: cuadrícula de mosaicos ── */}
						<View className="mt-4 flex-row flex-wrap" style={{ marginHorizontal: -6 }}>
							<InfoTile
								tone="sun"
								icon={<CalendarIcon size={16} color={INK} strokeWidth={2.5} />}
								label="Fecha límite"
								value={formatLongDate(task.due_date)}
							/>
							{task.due_time ? (
								<InfoTile
									tone="peach"
									icon={<Clock size={16} color={INK} strokeWidth={2.5} />}
									label="Hora límite"
									value={formatTime12(task.due_time)}
								/>
							) : null}
							<InfoTile
								tone="lilac"
								icon={<Repeat size={16} color={INK} strokeWidth={2.5} />}
								label="Frecuencia"
								value={FREQUENCY_LABELS[task.frequency_type]}
							/>
							<InfoTile
								tone="mint"
								icon={<Dumbbell size={16} color={INK} strokeWidth={2.5} />}
								label="Esfuerzo físico"
								value={EFFORT_LABELS[task.physical_effort] ?? "—"}
								footer={<EffortDots value={task.physical_effort} />}
							/>
						</View>
					</ScrollView>

					{/* ── Bottom actions ── */}
					<View
						className="gap-3 px-5 pb-10 pt-3"
						style={{ backgroundColor: BACKGROUND }}
					>
						<Button
							variant={task.is_completed ? "secondary" : "primary"}
							label={
								task.is_completed
									? "Marcar como pendiente"
									: "Marcar como completada"
							}
							icon={
								<CheckCircle2
									size={20}
									color={task.is_completed ? BLUE : "#fff"}
								/>
							}
							loading={isToggling}
							onPress={() => {
								if (!task.is_completed) {
									Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
								}
								handleToggle();
							}}
						/>

						<Button
							variant="secondary"
							label="Editar tarea"
							icon={<Pencil size={18} color={INK} />}
							onPress={handleEdit}
						/>
					</View>
				</>
			)}

			{/* ── Overflow menu ── */}
			<ActionSheet visible={menuOpen} onClose={() => setMenuOpen(false)}>
				<ActionItem
					icon={<Pencil size={20} color={INK} />}
					tint={FILLS.sky}
					label="Editar"
					onPress={handleEdit}
				/>
				<ActionItem
					icon={<ArrowLeftRight size={20} color={INK} />}
					tint={FILLS.lilac}
					label="Reasignar"
					onPress={() => {
						setMenuOpen(false);
						setReassignOpen(true);
					}}
				/>
				<ActionItem
					icon={<Trash2 size={20} color={INK} />}
					tint={FILLS.peach}
					label="Eliminar"
					destructive
					onPress={handleDelete}
				/>
			</ActionSheet>

			{/* ── Reassign member picker ── */}
			<ActionSheet
				visible={reassignOpen}
				onClose={() => setReassignOpen(false)}
				title="Reasignar a"
			>
				{reassignCandidates.length === 0 ? (
					<Text className="px-5 py-4 text-base font-nunito-semibold text-ink-soft">
						No hay miembros en este hogar.
					</Text>
				) : (
					reassignCandidates.map((m) => {
						const active = m.user_id === task?.responsible_id;
						return (
							<Pressable
								key={m.user_id}
								onPress={() => handleReassign(m.user_id)}
								disabled={isReassigning}
								accessibilityRole="button"
								accessibilityLabel={`Reasignar a ${memberFullName(m)}`}
								accessibilityState={{ selected: active, disabled: isReassigning }}
								className="mx-3 min-h-[60px] flex-row items-center rounded-2xl px-3 py-2.5"
								style={({ pressed }) => [
									active
										? brutalBox({ bg: FILLS.sun, offset: 0 })
										: { backgroundColor: pressed ? "#F2F1EC" : "transparent", borderWidth: 2, borderColor: "transparent" },
									{ opacity: isReassigning ? 0.6 : 1 },
								]}
							>
								<Avatar
									initials={memberInitials(m)}
									colorIndex={memberIndex(m.user_id)}
									size={42}
								/>
								<Text className="ml-3 flex-1 text-base font-nunito-bold text-ink">
									{memberFullName(m)}
								</Text>
								{active ? (
									<CheckCircle2 size={22} color={INK} />
								) : null}
							</Pressable>
						);
					})
				)}
			</ActionSheet>
		</View>
	);
}

function StatusBadge({ completed }: { completed: boolean }) {
	return (
		<View
			className="flex-row items-center gap-2 self-start rounded-lg px-2.5 py-1"
			style={[brutalBox({ offset: 0 }), hardShadow(2), { transform: [{ rotate: "-2deg" }] }]}
		>
			<View
				className="h-3 w-3 rounded-full"
				style={{ backgroundColor: completed ? FILLS.mint : BLUE, borderWidth: 2, borderColor: OUTLINE }}
			/>
			<Text className="text-sm font-nunito-black text-ink">
				{completed ? "Completada" : "Pendiente"}
			</Text>
		</View>
	);
}

function CardLabel({ children }: { children: React.ReactNode }) {
	return (
		<Text className="text-[13px] font-nunito-extrabold text-ink-soft">
			{children}
		</Text>
	);
}

// Mosaico de dato (mitad de ancho): ícono en círculo de color, etiqueta y valor.
function InfoTile({
	tone,
	icon,
	label,
	value,
	footer,
}: {
	tone: Tone;
	icon: React.ReactNode;
	label: string;
	value: string;
	footer?: React.ReactNode;
}) {
	return (
		<View className="w-1/2 p-1.5">
			<View
				className="min-h-[112px] rounded-3xl p-4"
				style={brutalBox({ offset: 3 })}
				accessible
				accessibilityLabel={`${label}: ${value}`}
			>
				<IconTile bg={TONE_FILL[tone]} size={34}>
					{icon}
				</IconTile>
				<View className="mt-2.5">
					<CardLabel>{label}</CardLabel>
				</View>
				<Text className="mt-0.5 text-base font-nunito-black text-ink">{value}</Text>
				{footer ? <View className="mt-2">{footer}</View> : null}
			</View>
		</View>
	);
}

function EffortDots({ value }: { value: number }) {
	return (
		<View className="flex-row items-center gap-1.5">
			{[1, 2, 3, 4, 5].map((i) => (
				<View
					key={i}
					className="h-3 w-3 rounded-full"
					style={{ backgroundColor: i <= value ? FILLS.mint : SURFACE, borderWidth: 2, borderColor: OUTLINE }}
				/>
			))}
		</View>
	);
}

function ActionSheet({
	visible,
	onClose,
	title,
	children,
}: {
	visible: boolean;
	onClose: () => void;
	title?: string;
	children: React.ReactNode;
}) {
	return (
		<Modal
			visible={visible}
			transparent
			animationType="slide"
			onRequestClose={onClose}
		>
			<Pressable
				className="flex-1 justify-end"
				style={{ backgroundColor: BACKDROP }}
				onPress={onClose}
				accessibilityLabel="Cerrar"
			>
				<Pressable
					className="rounded-t-[28px] pb-10 pt-2"
					style={{ backgroundColor: BACKGROUND, borderWidth: 2, borderBottomWidth: 0, borderColor: OUTLINE }}
					onPress={(e) => e.stopPropagation()}
				>
					<View className="mb-2 mt-1 h-[5px] w-11 self-center rounded-full" style={{ backgroundColor: OUTLINE }} />
					{title ? (
						<View className="flex-row items-center justify-between px-5 py-2">
							<Text className="text-2xl font-nunito-black text-ink" accessibilityRole="header">
								{title}
							</Text>
							<Pressable
								onPress={onClose}
								hitSlop={4}
								accessibilityRole="button"
								accessibilityLabel="Cerrar"
								className="h-11 w-11 items-center justify-center rounded-xl"
								style={brutalBox({ offset: 2 })}
							>
								<X size={20} color={INK} strokeWidth={2.75} />
							</Pressable>
						</View>
					) : null}
					<View className="gap-1 pt-1">{children}</View>
				</Pressable>
			</Pressable>
		</Modal>
	);
}

function ActionItem({
	icon,
	tint,
	label,
	onPress,
	destructive,
}: {
	icon: React.ReactNode;
	tint: string;
	label: string;
	onPress: () => void;
	destructive?: boolean;
}) {
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			className="mx-3 min-h-[56px] flex-row items-center gap-3 rounded-2xl px-3"
			style={({ pressed }) => ({ backgroundColor: pressed ? "#F2F1EC" : "transparent" })}
		>
			<IconTile bg={tint}>{icon}</IconTile>
			<Text
				className="text-base font-nunito-extrabold"
				style={{ color: destructive ? ERROR : INK }}
			>
				{label}
			</Text>
		</Pressable>
	);
}
