import type { ButtonInteraction } from "discord.js";

export default interface Button {
	customId: string;
	restricted: boolean;
	handle: (button: ButtonInteraction, args: string[]) => Promise<void>;
}
