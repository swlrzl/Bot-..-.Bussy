import path from "node:path";
import dotenv from "dotenv";

dotenv.config();

export const env = {
  token: process.env.DISCORD_TOKEN ?? "",
  clientId: process.env.DISCORD_CLIENT_ID ?? "",
  guildId: process.env.DISCORD_GUILD_ID ?? "",
  defaultWelcomeMessage:
    process.env.DEFAULT_WELCOME_MESSAGE ?? "Welcome {user} to **{server}**!",
  dataPath: path.join(process.cwd(), "data", "bot-data.json"),
};

export function assertRequiredEnv() {
  const missing = [
    ["DISCORD_TOKEN", env.token],
    ["DISCORD_CLIENT_ID", env.clientId],
    ["DISCORD_GUILD_ID", env.guildId],
  ].filter(([, value]) => !value);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing
        .map(([key]) => key)
        .join(", ")}`
    );
  }
}
