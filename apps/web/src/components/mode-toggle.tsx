"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

export function ModeToggle() {
	const { resolvedTheme, setTheme } = useTheme();

	return (
		<button
			aria-label="切换明暗主题"
			className="trend-icon-button trend-theme-button"
			onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
			title="切换明暗主题"
			type="button"
		>
			<Sun aria-hidden="true" className="trend-theme-sun" size={17} />
			<Moon aria-hidden="true" className="trend-theme-moon" size={17} />
		</button>
	);
}
