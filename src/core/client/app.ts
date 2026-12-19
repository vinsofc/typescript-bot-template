import {
	bold,
	Client,
	Collection,
	ContainerBuilder,
	Events,
	MessageFlags,
	REST,
	Routes,
	SeparatorBuilder,
	TextDisplayBuilder,
	time,
	TimestampStyles,
} from "discord.js";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { Database } from "bun:sqlite";
import { and, eq } from "drizzle-orm";

import cooldowns from "../database/schemas/cooldowns";
import type Button from "../interfaces/Button";
import type Slash from "../interfaces/Slash";
import secrets from "../utils/secrets";
import logger from "../utils/logger";

class App extends Client {
	public readonly sqlite = new Database("database.sqlite", { strict: true });
	public readonly database = drizzle({ client: this.sqlite });

	public slashes = new Collection<string, Slash>();
	public buttons = new Collection<string, Button>();

	public async start() {
		try {
			this.#loadProcesses();

			this.#loadDatabase();

			await this.#loadInteractionFiles();

			this.#loadEvents();

			await this.login(secrets.appToken);
		} catch (err) {
			logger.fatal({ err }, "Boot Failed");

			process.exit(1);
		}
	}

	public async close() {
		this.sqlite.close();

		await this.destroy();

		process.exit(1);
	}

	public async registerSlashes() {
		await this.#loadInteractionFiles();

		try {
			const rest = new REST().setToken(secrets.appToken);
			const body = [...this.slashes.values()].map((slash) =>
				slash.data.toJSON(),
			);

			await rest.put(Routes.applicationCommands(secrets.appId), { body });

			logger.info({ slashes: body.length }, "Slashes Registered");
		} catch (err) {
			logger.error({ err }, "Registraton Failed");
		}
	}

	public defineSlash(slash: Slash) {
		if (this.slashes.has(slash.data.name)) {
			logger.warn({ slash: slash.data.name }, "Slash Duplicated");
		}

		this.slashes.set(slash.data.name, slash);
	}

	public defineButton(button: Button) {
		if (this.buttons.has(button.customId)) {
			logger.warn({ button: button.customId }, "Button Duplicated");
		}

		this.buttons.set(button.customId, button);
	}

	#loadProcesses() {
		process.on("unhandledRejection", (err) => {
			logger.error({ err }, "Unhandled Rejection");
		});

		process.on("uncaughtException", (err) => {
			logger.error({ err }, "Uncaught Exception");
		});

		process.on("SIGINT", async () => {
			await this.close();
		});

		process.on("SIGTERM", async () => {
			await this.close();
		});
	}

	#loadDatabase() {
		this.sqlite.run("PRAGMA journal_mode = WAL;");

		migrate(this.database, {
			migrationsFolder: "./src/core/database/migrations",
		});
	}

	async #loadInteractionFiles() {
		const files = new Bun.Glob("src/interactions/**/*.ts");

		for await (const file of files.scan({ cwd: ".", absolute: true })) {
			await import(file);
		}

		logger.info("Interactions Loaded");
	}

	#loadEvents() {
		this.once(Events.ClientReady, () => {
			logger.info(
				{ guilds: this.guilds.cache.size, users: this.users.cache.size },
				"App Ready",
			);
		});

		this.on(Events.InteractionCreate, async (interaction) => {
			if (interaction.isChatInputCommand()) {
				const slash = this.slashes.get(interaction.commandName);

				if (!slash) return;

				const currentTime = Date.now();

				const [cooldown] = await this.database
					.select()
					.from(cooldowns)
					.where(
						and(
							eq(cooldowns.userId, interaction.user.id),
							eq(cooldowns.slashId, interaction.commandId),
						),
					)
					.limit(1);

				if (cooldown && currentTime < cooldown.expiration) {
					const timestamp = Math.round(cooldown.expiration / 1_000);

					const response = new ContainerBuilder()
						.addTextDisplayComponents(
							new TextDisplayBuilder().setContent(bold("Cooldown")),
						)
						.addSeparatorComponents(new SeparatorBuilder())
						.addTextDisplayComponents(
							new TextDisplayBuilder().setContent(
								`You can use this slash again ${time(timestamp, TimestampStyles.RelativeTime)}`,
							),
						);

					await interaction.reply({
						components: [response],
						flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
					});
				}

				const expiration = currentTime + slash.cooldown * 1_000;

				await this.database
					.insert(cooldowns)
					.values({
						userId: interaction.user.id,
						slashId: interaction.commandId,
						expiration,
					})
					.onConflictDoUpdate({
						target: [cooldowns.userId, cooldowns.slashId],
						set: { expiration },
					});

				try {
					await slash.handle(interaction);
				} catch (err) {
					logger.error({ err }, "Interaction Failed");

					const response = new ContainerBuilder()
						.addTextDisplayComponents(
							new TextDisplayBuilder().setContent(bold("Interaction Failed")),
						)
						.addSeparatorComponents(new SeparatorBuilder())
						.addTextDisplayComponents(
							new TextDisplayBuilder().setContent(
								"There was an error while executing this slash",
							),
						);

					if (interaction.replied || interaction.deferred) {
						await interaction.followUp({
							components: [response],
							flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
						});
					} else {
						await interaction.reply({
							components: [response],
							flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
						});
					}
				}
			} else if (interaction.isButton()) {
				const [customId, ...args] = interaction.customId.split(":");

				if (!customId) return;

				const button = this.buttons.get(customId);

				if (!button) return;

				if (button.restricted) {
					const authorId = interaction.message.interactionMetadata?.user.id;

					if (authorId && authorId !== interaction.user.id) {
						const response = new ContainerBuilder()
							.addTextDisplayComponents(
								new TextDisplayBuilder().setContent(bold("Button")),
							)
							.addSeparatorComponents(new SeparatorBuilder())
							.addTextDisplayComponents(
								new TextDisplayBuilder().setContent(
									"You do not have a permission to use this button",
								),
							);

						await interaction.reply({
							components: [response],
							flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
						});

						return;
					}
				}

				try {
					await button.handle(interaction, args);
				} catch (err) {
					logger.error({ err }, "Interaction Failed");

					const response = new ContainerBuilder()
						.addTextDisplayComponents(
							new TextDisplayBuilder().setContent(bold("Interaction Failed")),
						)
						.addSeparatorComponents(new SeparatorBuilder())
						.addTextDisplayComponents(
							new TextDisplayBuilder().setContent(
								"There was an error while executing this button",
							),
						);

					if (interaction.replied || interaction.deferred) {
						await interaction.followUp({
							components: [response],
							flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
						});
					} else {
						await interaction.reply({
							components: [response],
							flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
						});
					}
				}
			}
		});
	}
}

const app = new App({ intents: 0 });

export default app;
