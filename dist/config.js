"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
exports.assertRequiredEnv = assertRequiredEnv;
const node_path_1 = __importDefault(require("node:path"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
exports.env = {
    token: process.env.DISCORD_TOKEN ?? "",
    clientId: process.env.DISCORD_CLIENT_ID ?? "",
    guildId: process.env.DISCORD_GUILD_ID ?? "",
    defaultWelcomeMessage: process.env.DEFAULT_WELCOME_MESSAGE ?? "Welcome {user} to **{server}**!",
    dataPath: node_path_1.default.join(process.cwd(), "data", "bot-data.json"),
};
function assertRequiredEnv() {
    const missing = [
        ["DISCORD_TOKEN", exports.env.token],
        ["DISCORD_CLIENT_ID", exports.env.clientId],
        ["DISCORD_GUILD_ID", exports.env.guildId],
    ].filter(([, value]) => !value);
    if (missing.length > 0) {
        throw new Error(`Missing required environment variables: ${missing
            .map(([key]) => key)
            .join(", ")}`);
    }
}
