import logger from "./logger";

function validateEnv(variable: string) {
	const value = Bun.env[variable];

	if (!value) {
		logger.fatal({ variable }, "Variable Invalid");

		process.exit(1);
	}

	return value;
}

const secrets = {
	appToken: validateEnv("APP_TOKEN"),
	appId: validateEnv("APP_ID"),
};

export default secrets;
