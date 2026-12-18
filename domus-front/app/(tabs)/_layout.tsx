import { Tabs, useRouter } from "expo-router";
import { CheckSquare, Home, Plus, Settings, Users } from "lucide-react-native";
import React from "react";
import { Platform, View } from "react-native";

import { HapticTab } from "@/components/haptic-tab";
import { Pressable } from "@/components/ui/pressable";
import {
	BLUE,
	brutalBox,
	INK,
	INK_SOFT,
	OUTLINE,
	pressedShift,
	SELECTED,
	SURFACE,
} from "@/constants/colors";

const FAB_SIZE = 60;

// Ícono de pestaña: la activa se marca con una pastilla amarilla contorneada.
function TabIcon({
	Icon,
	color,
	focused,
}: {
	Icon: typeof Home;
	color: string;
	focused: boolean;
}) {
	return (
		<View
			className="h-8 w-14 items-center justify-center rounded-xl"
			style={{
				backgroundColor: focused ? SELECTED : "transparent",
				borderWidth: 2,
				borderColor: focused ? OUTLINE : "transparent",
			}}
		>
			<Icon size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
		</View>
	);
}

export default function TabLayout() {
  const router = useRouter();

  return (
    <View className="flex-1">
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarButton: HapticTab,
          tabBarActiveTintColor: INK,
          tabBarInactiveTintColor: INK_SOFT,
          tabBarShowLabel: true,
          tabBarLabelStyle: {
            fontFamily: "Nunito_800ExtraBold",
            fontSize: 12,
            marginTop: 2,
          },
          tabBarStyle: {
            height: Platform.OS === "ios" ? 88 : 66,
            paddingTop: 8,
            paddingBottom: Platform.OS === "ios" ? 28 : 8,
            backgroundColor: SURFACE,
            borderTopColor: OUTLINE,
            borderTopWidth: 2,
            // Sin elevación: en Android la barra quedaría por encima del FAB.
            elevation: 0,
            shadowOpacity: 0,
          },
        }}
      >
        {/* index = setup-household: NO debe ser una tab visible.
            href: null lo oculta de la barra pero sigue siendo la ruta por
            defecto del grupo (a la que puedes redirigir si no hay casa). */}
        <Tabs.Screen name="index" options={{ href: null }} />

        {/* Inicio → home.tsx (tu dashboard real) */}
        <Tabs.Screen
          name="home"
          options={{
            title: "Inicio",
            tabBarIcon: ({ color, focused }) => (
              <TabIcon Icon={Home} color={color} focused={focused} />
            ),
          }}
        />

        {/* Tareas → tasks.tsx */}
        <Tabs.Screen
          name="tasks"
          options={{
            title: "Tareas",
            tabBarIcon: ({ color, focused }) => (
              <TabIcon Icon={CheckSquare} color={color} focused={focused} />
            ),
          }}
        />

        {/* Familia → family.tsx */}
        <Tabs.Screen
          name="family"
          options={{
            title: "Familia",
            tabBarIcon: ({ color, focused }) => (
              <TabIcon Icon={Users} color={color} focused={focused} />
            ),
          }}
        />

        {/* Perfil → profile.tsx */}
        <Tabs.Screen
          name="profile"
          options={{
            title: "Perfil",
            tabBarIcon: ({ color, focused }) => (
              <TabIcon Icon={Settings} color={color} focused={focused} />
            ),
          }}
        />
      </Tabs>

      {/* ── FAB flotante: encima de la barra, sin ser una tab ── */}
      <Pressable
        onPress={() => router.push("/tasks/create")}
        accessibilityRole="button"
        accessibilityLabel="Crear tarea"
        className="absolute self-center items-center justify-center"
        style={({ pressed }) => [
          {
            bottom: Platform.OS === "ios" ? 44 : 38,
            width: FAB_SIZE,
            height: FAB_SIZE,
            borderRadius: 20,
            zIndex: 10,
          },
          brutalBox({ bg: BLUE, offset: 4 }),
          pressedShift(pressed, 4),
        ]}
      >
        <Plus size={30} color="#fff" strokeWidth={3} />
      </Pressable>
    </View>
  );
}

