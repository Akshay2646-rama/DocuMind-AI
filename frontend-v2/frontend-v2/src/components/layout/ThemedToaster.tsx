import { Toaster } from "sonner";
import { useThemeStore } from "@/store/themeStore";

/** Toast notifications that follow the app's dark/light theme. */
export function ThemedToaster() {
  const theme = useThemeStore((s) => s.theme);
  return <Toaster theme={theme} position="top-right" richColors closeButton />;
}
