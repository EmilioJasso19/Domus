/** @type {import('tailwindcss').Config} */
module.exports = {
	// NOTE: Update this to include the paths to all files that contain Nativewind classes.
	content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
	presets: [require("nativewind/preset")],
	theme: {
		extend: {
			// Mantener sincronizado con constants/colors.ts
			colors: {
				cream: "#FAFAF8",
				line: "#ECEAE4",
				fill: { sun: "#FFD25A", mint: "#86E29A", peach: "#FF9F80", lilac: "#B9A7FF", sky: "#A9BEFF" },
				ink: {
					DEFAULT: "#1E2235",
					soft: "#4B5165",
					muted: "#6B7080",
				},
				brand: {
					DEFAULT: "#3A63FA",
					ink: "#2A4BD8",
					pressed: "#2F55E6",
					wash: "#EDF1FF",
					soft: "#DCE4FF",
				},
				mint: { DEFAULT: "#86E29A", wash: "#E6F6EA", soft: "#CDEFD6", ink: "#1A7330" },
				sun: { wash: "#FFF4D9", soft: "#FFE7A8", ink: "#8A5A00" },
				peach: { wash: "#FFEBE3", soft: "#FFD4C3", ink: "#B4401F" },
				lilac: { wash: "#F0ECFF", soft: "#DDD4FF", ink: "#5B3FC4" },
			},
			fontFamily: {
				nunito: ["Nunito_400Regular"],
				"nunito-regular": ["Nunito_400Regular"],
				"nunito-medium": ["Nunito_500Medium"],
				"nunito-semibold": ["Nunito_600SemiBold"],
				"nunito-bold": ["Nunito_700Bold"],
				"nunito-extrabold": ["Nunito_800ExtraBold"],
				"nunito-black": ["Nunito_900Black"],
			},
		},
	},
	plugins: [],
};
