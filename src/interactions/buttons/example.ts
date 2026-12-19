import app from "../../core/client/app";

app.defineButton({
	customId: "example",
	restricted: true,
	handle: async (button, args) => {
		const [mentioned] = args;

		await button.reply(`mentioned: ${mentioned}`);
	},
});
