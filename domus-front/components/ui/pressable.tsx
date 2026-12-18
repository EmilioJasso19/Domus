import React, { forwardRef, useState } from "react";
import {
	type GestureResponderEvent,
	Pressable as RNPressable,
	type PressableProps,
	type View,
} from "react-native";

/**
 * Pressable compatible con NativeWind v4.
 *
 * NativeWind descarta el `style` cuando es una función (`({ pressed }) => …`)
 * y el componente también tiene `className`: el elemento pierde tamaño, fondo
 * y posición. Este componente resuelve el estado "presionado" por su cuenta y
 * entrega a NativeWind un estilo ya calculado, así ambas props conviven.
 *
 * Úsalo en lugar del Pressable de react-native siempre que `style` sea una
 * función. Con un `style` normal se comporta igual que el original.
 */
export const Pressable = forwardRef<View, PressableProps>(function Pressable(
	{ style, children, onPressIn, onPressOut, ...props },
	ref,
) {
	const [pressed, setPressed] = useState(false);

	return (
		<RNPressable
			ref={ref}
			{...props}
			onPressIn={(event: GestureResponderEvent) => {
				setPressed(true);
				onPressIn?.(event);
			}}
			onPressOut={(event: GestureResponderEvent) => {
				setPressed(false);
				onPressOut?.(event);
			}}
			style={typeof style === "function" ? style({ pressed }) : style}
		>
			{typeof children === "function" ? children({ pressed }) : children}
		</RNPressable>
	);
});
