type Platform = "web" | "mobile" | "desktop" | "server";

interface Developer {
  name: string;
  loves: readonly string[];
  builds: Record<Platform, readonly string[]>;
  motto: string;
}

export const me = {
  name: "Veyro-Studios",
  loves: ["TypeScript", "JavaScript", "Kotlin"],
  builds: {
    web: ["Angular", "React", "Next.js", "Vue", "Svelte"],
    mobile: ["React Native", "Expo", "Jetpack Compose"],
    desktop: ["Electron", "Tauri"],
    server: ["Node.js", "NestJS", "Express", "Ktor"],
  },
  motto: "Make it work, then make it beautiful.",
} as const satisfies Developer;
