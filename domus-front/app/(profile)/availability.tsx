import DateTimePicker from "@react-native-community/datetimepicker";
import { useRouter } from "expo-router";
import { CalendarDays, ChevronDown, Clock, Plus } from "lucide-react-native";
import { useCallback,useEffect, useState } from "react"; 
import {
	ActivityIndicator,
	Platform,
	ScrollView,
	Text,
	UIManager,
	View,
} from "react-native";
import { Calendar } from "react-native-calendars";
import Toast from 'react-native-toast-message';

import axios from "@/api/axios";
import { SavedBlockCard } from "@/components/profile/saved-block-card";
import { SectionEmpty } from "@/components/section-empty";
import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/ui/field-label";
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
	pressedShift,
	SELECTED,
	SURFACE,
	TONES,
} from "@/constants/colors";
import { formatTime } from "@/helpers/format-time";
import { useHomeStore } from "@/store/home-store";
import { animateNextLayout } from "@/utils/motion";

if (
	Platform.OS === "android" &&
	UIManager.setLayoutAnimationEnabledExperimental
) {
	UIManager.setLayoutAnimationEnabledExperimental(true);
}

type Mode = "recurrent" | "temporal";
type PickerTarget = "recFrom" | "recTo" | "tempFrom" | "tempTo" | null;

type RecurrentBlock = {
	id: string;
	dayId: number;
	from: string;
	to: string;
};

type TemporalBlock = {
	id: string;
	startDate: string;
	endDate: string;
	from: string;
	to: string;
};

const DAYS = [
	{ id: 0, label: "L", name: "Lunes", api_value: "monday" },
	{ id: 1, label: "M", name: "Martes", api_value: "tuesday" },
	{ id: 2, label: "M", name: "Miércoles", api_value: "wednesday" },
	{ id: 3, label: "J", name: "Jueves", api_value: "thursday" },
	{ id: 4, label: "V", name: "Viernes", api_value: "friday" },
	{ id: 5, label: "S", name: "Sábado", api_value: "saturday" },
	{ id: 6, label: "D", name: "Domingo", api_value: "sunday" },
];

const makeTime = (hours: number, minutes: number) => {
	const d = new Date();
	d.setHours(hours, minutes, 0, 0);
	return d;
};

const displayDate = (iso: string) =>
	iso ? iso.split("-").reverse().join("/") : "dd/mm/yyyy";

const shortDate = (iso: string) =>
	new Date(`${iso}T00:00:00`).toLocaleDateString("es-MX", {
		day: "numeric",
		month: "short",
	});

const today = new Date().toISOString().split("T")[0];

const apiTimeToDisplay = (t: string) => {
	const [h, m] = t.split(":").map(Number);
	const period = h >= 12 ? "PM" : "AM";
	const hour12 = h % 12 === 0 ? 12 : h % 12;
	return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
};

const apiDayToId = (api: string) => DAYS.find((d) => d.api_value === api)?.id ?? 0;

export default function AvailabilityScreen() {
	const router = useRouter();
	const { householdIdSelected } = useHomeStore();

	const [mode, setMode] = useState<Mode>("recurrent");
	const [pickerTarget, setPickerTarget] = useState<PickerTarget>(null);

	// ── Recurrente ──
	const [selectedDays, setSelectedDays] = useState<number[]>([1]);
	const [recFrom, setRecFrom] = useState<Date>(makeTime(18, 0));
	const [recTo, setRecTo] = useState<Date>(makeTime(21, 0));
	const [recBlocks, setRecBlocks] = useState<RecurrentBlock[]>([]);

	// ── Temporal ──
	const [startDate, setStartDate] = useState("");
	const [endDate, setEndDate] = useState("");
	const [tempFrom, setTempFrom] = useState<Date>(makeTime(18, 0));
	const [tempTo, setTempTo] = useState<Date>(makeTime(21, 0));
	const [tempBlocks, setTempBlocks] = useState<TemporalBlock[]>([]);
	const [showStartCal, setShowStartCal] = useState(false);
	const [showEndCal, setShowEndCal] = useState(false);

	// Carga de bloques guardados (se muestra en la sección "Bloques guardados").
	const [loading, setLoading] = useState(false);

	const fetchBlocks = useCallback(async () => {
		if (!householdIdSelected) return;
		setLoading(true);
		try {
			const { data } = await axios.get("/availability", {
				params: { home_id: householdIdSelected },
			});

			const recurrent: RecurrentBlock[] = [];
			const temporal: TemporalBlock[] = [];

			for (const item of data) {
				const from = apiTimeToDisplay(item.start_time);
				const to = apiTimeToDisplay(item.end_time);

				if (item.start_date && item.end_date) {
					temporal.push({
						id: String(item.id),
						startDate: item.start_date,
						endDate: item.end_date,
						from,
						to,
					});
				} else {
					recurrent.push({ id: String(item.id), dayId: apiDayToId(item.day), from, to });
				}
			}

			setRecBlocks(recurrent.sort((a, b) => a.dayId - b.dayId));
			setTempBlocks(temporal);
		} catch (e) {
			console.error("Error al cargar bloques:", e);
		} finally {
			setLoading(false);
		}
	}, [householdIdSelected]);

	useEffect(() => {
		fetchBlocks();
	}, [fetchBlocks]);

	const switchMode = (next: Mode) => {
		animateNextLayout();
		setMode(next);
	};

	const toggleDay = (dayId: number) =>
		setSelectedDays((prev) =>
			prev.includes(dayId)
				? prev.filter((d) => d !== dayId)
				: [...prev, dayId],
		);

	const pickerValue = (() => {
		switch (pickerTarget) {
			case "recFrom":
				return recFrom;
			case "recTo":
				return recTo;
			case "tempFrom":
				return tempFrom;
			case "tempTo":
				return tempTo;
			default:
				return new Date();
		}
	})();

	const handleTimeChange = (selected?: Date) => {
		if (!selected) return;
		switch (pickerTarget) {
			case "recFrom":
				return setRecFrom(selected);
			case "recTo":
				return setRecTo(selected);
			case "tempFrom":
				return setTempFrom(selected);
			case "tempTo":
				return setTempTo(selected);
		}
	};

	const handleAddRecurrent = async () => {
		if (selectedDays.length === 0 || !householdIdSelected) return;
		const start_time = formatTime(recFrom);
		const end_time = formatTime(recTo);

		try {
			await Promise.all(
				selectedDays.map((dayId) =>
					axios.post("/availability", {
						home_id: householdIdSelected,
						day: DAYS.find((d) => d.id === dayId)?.api_value,
						start_time,
						end_time,
					}),
				),
			);
			await fetchBlocks(); // refresca desde la BD
			Toast.show({
				type: 'success',
				text1: 'Bloques recurrentes guardados',
			});
			setSelectedDays([]);
		} catch (e) {
			console.error("Error al guardar recurrente:", e);
			Toast.show({
				type: 'error',
				text1: 'Error al guardar bloques recurrentes',
			});
		}
	};

	const handleAddTemporal = async () => {
		if (!startDate || !endDate || !householdIdSelected) return;

		try {
			await axios.post("/availability", {
				home_id: householdIdSelected,
				day: DAYS[0].api_value,
				start_time: formatTime(tempFrom),
				end_time: formatTime(tempTo),
				start_date: startDate,
				end_date: endDate,
			});
			await fetchBlocks();
			Toast.show({
				type: 'success',
				text1: 'Bloque temporal guardado',
			});
			setStartDate("");
			setEndDate("");
		} catch (e) {
			console.error("Error al guardar temporal:", e);
			Toast.show({
				type: 'error',
				text1: 'Error al guardar bloque temporal',
			});
		}
	};

	const handleDeleteBlock = async (id: string) => {
		try {
			await axios.delete(`/availability/${id}`);
			await fetchBlocks();
			Toast.show({
				type: 'success',
				text1: 'Bloque eliminado',
			});
		} catch (e) {
			console.error("Error al eliminar bloque:", e);
			Toast.show({
				type: 'error',
				text1: 'Error al eliminar bloque',
			});
		}
	};

	const canAddTemporal = Boolean(startDate && endDate);

	return (
		<View className="flex-1" style={{ backgroundColor: BACKGROUND }}>
			{/* ── Header ── */}
			<ScreenHeader title="Disponibilidad" onBack={() => router.back()} />

			<ScrollView
				className="flex-1"
				contentContainerClassName="px-5 pb-12 pt-3"
				keyboardShouldPersistTaps="handled"
				showsVerticalScrollIndicator={false}
			>
				<Text className="mb-5 text-[15px] font-nunito-semibold leading-6 text-ink-soft">
					Indica cuándo puedes colaborar en casa para que el reparto sea justo.
				</Text>

				{/* ── Selector de modo ── */}
				<View className="mb-6">
					<SegmentedControl
						accessibilityLabel="Tipo de bloque"
						value={mode}
						onChange={switchMode}
						options={[
							{ key: "recurrent", label: "Recurrente" },
							{ key: "temporal", label: "Temporal" },
						]}
					/>
				</View>

				{mode === "recurrent" ? (
					<>
						<View
							className="rounded-[28px] p-5"
							style={brutalBox({ bg: TONES.blue.wash, offset: 4 })}
						>
							{/* ── Selección de días ── */}
							<FieldLabel>Seleccionar días</FieldLabel>
							<View className="mb-5 flex-row justify-between">
								{DAYS.map((day) => {
									const active = selectedDays.includes(day.id);
									return (
										<Pressable
											key={day.id}
											onPress={() => toggleDay(day.id)}
											accessibilityRole="checkbox"
											accessibilityState={{ checked: active }}
											accessibilityLabel={day.name}
											className="h-11 w-11 items-center justify-center rounded-xl"
											style={[
												brutalBox({ bg: active ? SELECTED : SURFACE, offset: active ? 0 : 3 }),
												active ? { transform: [{ translateX: 2 }, { translateY: 2 }] } : null,
											]}
										>
											<Text
												className={`text-base ${active ? "font-nunito-black" : "font-nunito-bold"}`}
												style={{ color: INK }}
											>
												{day.label}
											</Text>
										</Pressable>
									);
								})}
							</View>

							{/* ── Desde / Hasta ── */}
							<View className="mb-5 flex-row gap-3">
								<TimeField
									label="Desde"
									value={formatTime(recFrom)}
									onPress={() => setPickerTarget("recFrom")}
								/>
								<TimeField
									label="Hasta"
									value={formatTime(recTo)}
									onPress={() => setPickerTarget("recTo")}
								/>
							</View>

							<AddButton
								label="Agregar"
								disabled={selectedDays.length === 0}
								onPress={handleAddRecurrent}
							/>
						</View>

						{/* ── Bloques guardados ── */}
						<SavedHeader loading={loading} />
						{loading && recBlocks.length === 0 ? null : recBlocks.length === 0 ? (
							<SectionEmpty message="No hay bloques recurrentes guardados." />
						) : (
							<View className="gap-3">
								{recBlocks.map((block) => (
									<SavedBlockCard
										key={block.id}
										title={DAYS[block.dayId].name}
										subtitle={`${block.from} - ${block.to}`}
										onDelete={() =>
											handleDeleteBlock(block.id)
										}
									/>
								))}
							</View>
						)}
					</>
				) : (
					<>
						<View
							className="rounded-[28px] p-5"
							style={brutalBox({ bg: TONES.mint.wash, offset: 4 })}
						>
							{/* ── Rango de fechas ── */}
							<DateField
								label="Fecha de inicio"
								value={displayDate(startDate)}
								hasValue={Boolean(startDate)}
								open={showStartCal}
								onPress={() => {
									animateNextLayout();
									setShowEndCal(false);
									setShowStartCal((p) => !p);
								}}
							/>
							{showStartCal && (
								<View
									className="mt-2 overflow-hidden rounded-3xl"
									style={brutalBox({ offset: 0 })}
								>
									<Calendar
										onDayPress={(day) => {
											setStartDate(day.dateString);
											if (endDate && day.dateString > endDate) setEndDate("");
											animateNextLayout();
											setShowStartCal(false);
										}}
										markedDates={
											startDate
												? { [startDate]: { selected: true, selectedColor: BLUE } }
												: {}
										}
										minDate={today}
										theme={calendarTheme}
									/>
								</View>
							)}

							<View className="mt-4">
								<DateField
									label="Fecha de fin"
									value={displayDate(endDate)}
									hasValue={Boolean(endDate)}
									open={showEndCal}
									onPress={() => {
										animateNextLayout();
										setShowStartCal(false);
										setShowEndCal((p) => !p);
									}}
								/>
							</View>
							{showEndCal && (
								<View
									className="mt-2 overflow-hidden rounded-3xl"
									style={brutalBox({ offset: 0 })}
								>
									<Calendar
										onDayPress={(day) => {
											setEndDate(day.dateString);
											animateNextLayout();
											setShowEndCal(false);
										}}
										markedDates={
											endDate
												? { [endDate]: { selected: true, selectedColor: BLUE } }
												: {}
										}
										minDate={startDate || today}
										theme={calendarTheme}
									/>
								</View>
							)}

							{/* ── Desde / Hasta ── */}
							<View className="mb-5 mt-5 flex-row gap-3">
								<TimeField
									label="Desde"
									value={formatTime(tempFrom)}
									onPress={() => setPickerTarget("tempFrom")}
								/>
								<TimeField
									label="Hasta"
									value={formatTime(tempTo)}
									onPress={() => setPickerTarget("tempTo")}
								/>
							</View>

							<AddButton
								label="Agregar"
								disabled={!canAddTemporal}
								onPress={handleAddTemporal}
							/>
						</View>

						{/* ── Bloques temporales guardados ── */}
						<SavedHeader loading={loading} />
						{loading && tempBlocks.length === 0 ? null : tempBlocks.length === 0 ? (
							<SectionEmpty message="No hay bloques temporales guardados." />
						) : (
							<View className="gap-3">
								{tempBlocks.map((block) => (
									<SavedBlockCard
										key={block.id}
										title={`${shortDate(block.startDate)} - ${shortDate(
											block.endDate,
										)}`}
										subtitle={`${block.from} - ${block.to}`}
										accentColor={FILLS.mint}
										onDelete={() =>
											handleDeleteBlock(block.id)
										}
									/>
								))}
							</View>
						)}
					</>
				)}
			</ScrollView>

			{pickerTarget && (
				<View
					style={
						Platform.OS === "ios"
							? {
									backgroundColor: SURFACE,
									borderTopWidth: 2,
									borderTopColor: OUTLINE,
								}
							: undefined
					}
				>
					<DateTimePicker
						value={pickerValue}
						mode="time"
						display={Platform.OS === "ios" ? "spinner" : "default"}
						onChange={(event, selected) => {
							setPickerTarget(Platform.OS === "ios" ? pickerTarget : null);
							if (event.type === "set") handleTimeChange(selected);
						}}
					/>
				</View>
			)}

			{/* iOS: botón para cerrar el spinner */}
			{pickerTarget && Platform.OS === "ios" && (
				<View className="px-5 pb-6 pt-1" style={{ backgroundColor: SURFACE }}>
					<Button
						variant="soft"
						size="md"
						label="Listo"
						onPress={() => setPickerTarget(null)}
					/>
				</View>
			)}
		</View>
	);
}

const calendarTheme = {
	todayTextColor: BLUE,
	selectedDayBackgroundColor: BLUE,
	arrowColor: BLUE,
	textDayFontFamily: "Nunito_600SemiBold",
	textMonthFontFamily: "Nunito_800ExtraBold",
	textDayHeaderFontFamily: "Nunito_700Bold",
	textSectionTitleColor: INK_MUTED,
	dayTextColor: INK,
	monthTextColor: INK,
};

function SavedHeader({ loading }: { loading: boolean }) {
	return (
		<View className="mb-3 mt-8 flex-row items-center gap-2">
			<Text
				className="text-2xl font-nunito-black text-ink"
				accessibilityRole="header"
			>
				Bloques guardados
			</Text>
			{loading ? <ActivityIndicator size="small" color={BLUE} /> : null}
		</View>
	);
}

function TimeField({
	label,
	value,
	onPress,
}: {
	label: string;
	value: string;
	onPress: () => void;
}) {
	return (
		<View className="flex-1">
			<FieldLabel>{label}</FieldLabel>
			<Pressable
				onPress={onPress}
				accessibilityRole="button"
				accessibilityLabel={`${label}: ${value}`}
				className="h-14 flex-row items-center justify-between rounded-2xl px-4"
				style={({ pressed }) => [brutalBox({ offset: 3 }), pressedShift(pressed, 3)]}
			>
				<Text className="text-lg font-nunito-black text-ink">{value}</Text>
				<Clock size={18} color={INK} strokeWidth={2.5} />
			</Pressable>
		</View>
	);
}

function DateField({
	label,
	value,
	hasValue,
	open,
	onPress,
}: {
	label: string;
	value: string;
	hasValue: boolean;
	open: boolean;
	onPress: () => void;
}) {
	return (
		<View>
			<FieldLabel>{label}</FieldLabel>
			<Pressable
				onPress={onPress}
				accessibilityRole="button"
				accessibilityLabel={`${label}: ${hasValue ? value : "sin elegir"}`}
				accessibilityState={{ expanded: open }}
				className="h-14 flex-row items-center gap-3 rounded-2xl px-4"
				style={({ pressed }) => [
					brutalBox({ offset: 3, shadowColor: open ? BLUE : INK }),
					pressedShift(pressed, 3, open ? BLUE : INK),
				]}
			>
				<CalendarDays size={18} color={open ? BLUE : INK} strokeWidth={2.5} />
				<Text
					className={`flex-1 text-base ${hasValue ? "font-nunito-bold text-ink" : "font-nunito-semibold text-ink-muted"}`}
				>
					{value}
				</Text>
				<View style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}>
					<ChevronDown size={18} color={INK} strokeWidth={2.75} />
				</View>
			</Pressable>
		</View>
	);
}

function AddButton({
	label,
	disabled,
	onPress,
}: {
	label: string;
	disabled: boolean;
	onPress: () => void;
}) {
	return (
		<Button
			variant="mint"
			label={label}
			disabled={disabled}
			onPress={onPress}
			icon={<Plus size={20} color={INK} strokeWidth={2.75} />}
		/>
	);
}
