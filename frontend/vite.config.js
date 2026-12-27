import react from "@vitejs/plugin-react";
import tw from "@tailwindcss/vite";
export default { plugins: [react(), tw()], base: "./", server: { proxy: { "/api": { target: "http://127.0.0.1:8000", rewrite: (p) => p.slice(4) } } } };
