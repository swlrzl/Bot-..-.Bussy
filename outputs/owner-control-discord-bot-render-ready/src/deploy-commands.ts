import { REST, Routes } from "discord.js";
import { commandBuilders } from "./commands";
import { assertRequiredEnv, env } from "./config";

assertRequiredEnv();

async function main() {
  const rest = new REST({ version: "10" }).setToken(env.token);

  await rest.put(Routes.applicationGuildCommands(env.clientId, env.guildId), {
    body: commandBuilders,
  });

  console.log(`Deployed ${commandBuilders.length} guild commands to ${env.guildId}.`);
}

main().catch((error) => {
  console.error("Failed to deploy commands:", error);
  process.exitCode = 1;
});
