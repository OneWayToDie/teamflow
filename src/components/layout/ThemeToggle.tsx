"use client";

import { useEffect } from "react";

export function ThemeToggle() {
    // DOM (`html.dark`) is the single source of truth for the theme, so we do
    // not need React state (and avoid setState inside an effect / hydration mismatch).
    useEffect(() => {
        const stored = localStorage.getItem("theme");
        const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        const dark = stored === "dark" || (stored === null && prefersDark);
        document.documentElement.classList.toggle("dark", dark);
    }, []);

    function toggle() {
        const dark = document.documentElement.classList.toggle("dark");
        localStorage.setItem("theme", dark ? "dark" : "light");
    }

    return (
        <button
            type="button"
            onClick={toggle}
            className="rounded-md border border-gray-300 px-2 py-1 text-sm hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
            aria-label="Toggle theme"
            title="Toggle theme"
        >
            <span className="dark:hidden">🌙</span>
            <span className="hidden dark:inline">☀️</span>
        </button>
    );
}
