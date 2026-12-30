import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages は /world-heritage-surf/ の下で配信する
export default defineConfig({ base: "/world-heritage-surf/", plugins: [react()] });
