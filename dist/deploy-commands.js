"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const commands_1 = require("./commands");
const config_1 = require("./config");
(0, config_1.assertRequiredEnv)();
async function main() {
    const rest = new discord_js_1.REST({ version: "10" }).setToken(config_1.env.token);
    await rest.put(discord_js_1.Routes.applicationGuildCommands(config_1.env.clientId, config_1.env.guildId), {
        body: commands_1.commandBuilders,
    });
    console.log(`Deployed ${commands_1.commandBuilders.length} guild commands to ${config_1.env.guildId}.`);
}
main().catch((error) => {
    console.error("Failed to deploy commands:", error);
    process.exitCode = 1;
});
