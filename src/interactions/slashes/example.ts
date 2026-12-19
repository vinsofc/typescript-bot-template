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
