import { useEffect, useState, type ReactNode } from "react";
import { ThemeProvider } from "next-themes";
import { useAuth } from "@/hooks/useAuth";
import { getMyProfile, type Profile } from "@/lib/profiles";
import { personalColorTokens } from "@/lib/personalColor";

export default function AppearanceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [profile, setProfile] = useState<Profile | null>(null);
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      if (!user) { if (active) { setTheme("light"); setProfile(null); } return; }
      const profile = await getMyProfile();
      if (active) { setTheme(profile?.theme === "dark" ? "dark" : "light"); setProfile(profile); }
    };
    refresh().catch(() => {});
    const listener = () => { refresh().catch(() => {}); };
    window.addEventListener("profile-updated", listener);
    return () => { active = false; window.removeEventListener("profile-updated", listener); };
  }, [user]);
  useEffect(() => {
    const tokens = profile?.color_enabled ? personalColorTokens(profile.platform_color ?? "#55b4ec", theme === "dark") : {};
    Object.entries(tokens).forEach(([key, value]) => document.documentElement.style.setProperty(key, value));
    return () => Object.keys(tokens).forEach(key => document.documentElement.style.removeProperty(key));
  }, [profile, theme]);
  return <ThemeProvider attribute="class" forcedTheme={theme} defaultTheme="light" enableSystem={false} disableTransitionOnChange>{children}</ThemeProvider>;
}
