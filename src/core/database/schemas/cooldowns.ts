import { int, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

const cooldowns = sqliteTable(
	"cooldowns",
	{
		userId: text().notNull(),
		slashId: text().unique().notNull(),
		expiration: int().notNull(),
	},
	(table) => [primaryKey({ columns: [table.userId, table.slashId] })],
);

export default cooldowns;