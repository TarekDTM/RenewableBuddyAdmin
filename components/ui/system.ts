import { createSystem, defaultConfig } from "@chakra-ui/react"

export const system = createSystem(defaultConfig, {
  theme: {
    tokens: {
      fonts: {
        heading: { value: "var(--font-geist-sans), system-ui, sans-serif" },
        body: { value: "var(--font-geist-sans), system-ui, sans-serif" },
        mono: { value: "var(--font-geist-mono), ui-monospace, monospace" },
      },
      colors: {
        brand: {
          50: { value: "#ecfdf5" },
          100: { value: "#d1fae5" },
          200: { value: "#a7f3d0" },
          300: { value: "#6ee7b7" },
          400: { value: "#34d399" },
          500: { value: "#10b981" },
          600: { value: "#059669" },
          700: { value: "#047857" },
          800: { value: "#065f46" },
          900: { value: "#064e3b" },
        },
      },
    },
    semanticTokens: {
      colors: {
        // Needed for colorPalette="brand" on buttons, badges and the like.
        brand: {
          solid: { value: "{colors.brand.600}" },
          contrast: { value: "white" },
          fg: { value: { _light: "{colors.brand.700}", _dark: "{colors.brand.300}" } },
          muted: { value: { _light: "{colors.brand.100}", _dark: "{colors.brand.800}" } },
          subtle: { value: { _light: "{colors.brand.50}", _dark: "{colors.brand.900}" } },
          emphasized: { value: { _light: "{colors.brand.200}", _dark: "{colors.brand.700}" } },
          focusRing: { value: "{colors.brand.500}" },
        },
        // Chart series (validated: first three categorical slots of the
        // reference data-viz palette, light and dark steps).
        chart: {
          solar: { value: { _light: "#257de0", _dark: "#338ced" } },
          load: { value: { _light: "#f47230", _dark: "#e76624" } },
          grid: { value: { _light: "#00b894", _dark: "#00a888" } },
          axis: { value: { _light: "#94a3b8", _dark: "#64748b" } },
          gridline: { value: { _light: "#eef2f6", _dark: "#273449" } },
        },
        // Nested (not "app.x" keys) so the CSS variables are --chakra-colors-app-x,
        // which the SVG charts reference directly.
        app: {
          background: { value: { _light: "#f8fafc", _dark: "#0f172a" } },
          surface: { value: { _light: "#ffffff", _dark: "#1e293b" } },
          foreground: { value: { _light: "#0f172a", _dark: "#f8fafc" } },
          muted: { value: { _light: "#475569", _dark: "#cbd5e1" } },
          border: { value: { _light: "#e2e8f0", _dark: "#334155" } },
        },
      },
    },
  },
})
