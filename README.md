# Discord Bot Template

A fast, type-safe, and production-ready Discord bot template built with **TypeScript**, **Bun**, **Drizzle ORM**, and **SQLite**.

Skip the repetitive boilerplate. Clone this template, drop your token into `.env`, and start building slash commands in under a minute.


## Features

* **Fast Runtime** — Powered natively by [Bun](https://bun.com) for instant startups and hot reloading.
* **Zero-Boilerplate Auto-Loading** — Drop a file in `src/interactions/` and it loads automatically using Bun's `Glob` API.
* **Type-Safe `app.defineSlash()`** — Clean helper with full TypeScript autocomplete and option inference.
* **Pre-Wired Database** — Local-first persistence with `bun:sqlite` and [Drizzle ORM](https://orm.drizzle.team) (schema, client, and migration scripts ready to go).
* **Strict Env Validation** — Validates `APP_TOKEN` and `APP_ID` on startup with clear, human-readable errors.
* **Structured Pretty Logging** — Clean terminal logs during development with `pino` / `pino-pretty`.
* **Slash Command Deployer** — Register commands instantly with one command.


## Tech Stack

* **Runtime:** [Bun](https://bun.com)
* **Language:** [TypeScript](https://www.typescriptlang.org/) (strict mode)
* **Discord Library:** [discord.js](https://discord.js.org/)
* **Database:** `bun:sqlite` + [Drizzle ORM](https://orm.drizzle.team)
* **Logging:** [Pino](https://getpino.io/)


## Quick Start

### 1. Use This Template

Clone the repo:

```bash
git clone https://github.com/vinsofc/typescript-bot-template.git discord-bot
cd discord-bot
```

### 2. Install Dependencies

```bash
bun install
```

### 3. Configure Environment Variables

Copy the example env file and fill in your Discord bot credentials:

```bash
.env.example > .env
```

```env
APP_TOKEN=your_bot_token_here
APP_ID=your_bot_id_here
```

### 4. Push Database Schema & Deploy Commands

```bash
bunx drizzle-kit generate
bun run register

# Every changes on your database schemas must use "bunx drizzle-kit generate" in order to sync the modified schemas
```


### 5. Run the Bot

```bash
bun run start
```


## Creating a Command

Create a new file anywhere inside `src/interactions/slashes/` and export your command using `app.defineSlash()`:

```ts
import {
	ActionRowBuilder,
	bold,
	ButtonBuilder,
	ButtonStyle,
	ContainerBuilder,
	MessageFlags,
	SeparatorBuilder,
	SlashCommandBuilder,
	SlashCommandUserOption,
	TextDisplayBuilder,
} from "discord.js";

import app from "../../core/client/app";

app.defineSlash({
	data: new SlashCommandBuilder()
		.setName("example")
		.setDescription("Example slash")
		.addUserOption(
			new SlashCommandUserOption()
				.setName("user")
				.setDescription("User to check")
				.setRequired(true),
		),
	cooldown: 10,
	handle: async (slash) => {
		const user = slash.options.getUser("user", true);

		const response = new ContainerBuilder()
			.addTextDisplayComponents(
				new TextDisplayBuilder().setContent(bold("Example")),
			)
			.addSeparatorComponents(new SeparatorBuilder())
			.addTextDisplayComponents(
				new TextDisplayBuilder().setContent(`This is a pre-made example`),
			)
			.addActionRowComponents(
				new ActionRowBuilder<ButtonBuilder>().addComponents(
					new ButtonBuilder()
						.setCustomId(`example:${user}`)
						.setLabel("Example")
						.setStyle(ButtonStyle.Secondary),
				),
			);

		await slash.reply({
			components: [response],
			flags: MessageFlags.IsComponentsV2,
		});
	},
});
```

Then register it with `bun run register` and run `bun run start`.


## Handling a Button

Create a new file anywhere inside `src/interactions/buttons/` and export your button using `app.defineButton()`:

```ts
import app from "../../core/client/app";

app.defineButton({
	customId: "example",
	restricted: true,
	handle: async (button, args) => {
		const [mentioned] = args;

		await button.reply(`mentioned: ${mentioned}`);
	},
});
```

To add more options for args, use "customId:args1:args2:..."

## Deleting a Slash

Remove it from its source folder (`src/interactions/slashes`) or delete the file and register again.

## Contributing

Contributions, issues, and feature requests are welcome! Feel free to check the issues page or open a pull request.

## License

This project is licensed under the [MIT License](LICENSE).