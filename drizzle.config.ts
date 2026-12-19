import { defineConfig } from "drizzle-kit";

export default defineConfig({
	out: "./src/core/database/migrations",
	schema: "./src/core/database/schemas",
	dialect: "sqlite",
});
