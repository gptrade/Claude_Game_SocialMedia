import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Telegram Mini App ve statik hostlar için göreli yol
  base: "./",
});
