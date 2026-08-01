"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_http_1 = __importDefault(require("node:http"));
const discord_js_1 = require("discord.js");
const config_1 = require("./config");
const store_1 = require("./store");
const utils_1 = require("./utils");
(0, config_1.assertRequiredEnv)();
const store = new store_1.JsonStore();
const port = Number(process.env.PORT ?? 3000);
const pendingSayUploads = new Map();
const client = new discord_js_1.Client({
    intents: [
        discord_js_1.GatewayIntentBits.Guilds,
        discord_js_1.GatewayIntentBits.GuildMessages,
        discord_js_1.GatewayIntentBits.GuildMembers,
        discord_js_1.GatewayIntentBits.GuildMessageReactions,
        discord_js_1.GatewayIntentBits.MessageContent,
    ],
    partials: [discord_js_1.Partials.Message, discord_js_1.Partials.Channel, discord_js_1.Partials.Reaction],
});
function canSendMessages(channel) {
    return typeof channel === "object" && channel !== null && "send" in channel;
}
function getSayKey(guildId, channelId, authorId) {
    return `${guildId}:${channelId}:${authorId}`;
}
async function handlePendingSayMessage(message) {
    if (!message.guild || message.author.bot) {
        return;
    }
    const key = getSayKey(message.guild.id, message.channel.id, message.author.id);
    const pending = pendingSayUploads.get(key);
    if (!pending) {
        return;
    }
    if (pending.expiresAt < Date.now()) {
        pendingSayUploads.delete(key);
        return;
    }
    pendingSayUploads.delete(key);
    const files = (0, utils_1.firstAttachmentBatch)(message.attachments);
    const batches = (0, utils_1.chunkAttachments)(files, 10);
    if (!canSendMessages(message.channel)) {
        return;
    }
    if (batches.length === 0) {
        await message.channel.send({ content: pending.text });
    }
    else {
        for (const [index, batch] of batches.entries()) {
            await message.channel.send({
                content: index === 0 ? pending.text : undefined,
                files: batch,
            });
        }
    }
    await message.reply({
        content: `Posted your message with ${files.length} attachment(s).`,
        allowedMentions: { repliedUser: false },
    });
}
client.once(discord_js_1.Events.ClientReady, (readyClient) => {
    console.log(`Logged in as ${readyClient.user.tag}`);
});
const healthServer = node_http_1.default.createServer((request, response) => {
    if (request.url === "/healthz") {
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({
            ok: true,
            loggedIn: client.isReady(),
            user: client.user?.tag ?? null,
        }));
        return;
    }
    response.writeHead(200, { "Content-Type": "text/plain" });
    response.end("Discord bot is running.\n");
});
healthServer.listen(port, () => {
    console.log(`Health server listening on port ${port}`);
});
client.on(discord_js_1.Events.MessageCreate, async (message) => {
    try {
        await handlePendingSayMessage(message);
    }
    catch (error) {
        console.error("Failed to process pending /say upload:", error);
    }
});
client.on(discord_js_1.Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand() || !interaction.guild || !interaction.member) {
        return;
    }
    const member = interaction.member;
    const config = store.getGuild(interaction.guild.id);
    if (!(0, utils_1.canUseBot)(member, config)) {
        await interaction.reply({
            content: config.ownerRoleId
                ? "You need the configured owner role to use this bot."
                : "You need Administrator permission until an owner role is configured.",
            ephemeral: true,
        });
        return;
    }
    try {
        switch (interaction.commandName) {
            case "setup-owner-role": {
                const role = interaction.options.getRole("role", true);
                store.updateGuild(interaction.guild.id, (guildConfig) => {
                    guildConfig.ownerRoleId = role.id;
                });
                await interaction.reply(`Owner role set to ${role.toString()}. This role can bypass lockdown and use the bot.`);
                break;
            }
            case "role": {
                const user = interaction.options.getUser("user", true);
                const role = interaction.options.getRole("role", true);
                const subcommand = interaction.options.getSubcommand();
                const target = await interaction.guild.members.fetch(user.id);
                if (subcommand === "give") {
                    await target.roles.add(role.id);
                    await interaction.reply(`Gave ${role.toString()} to ${user.toString()}.`);
                }
                else {
                    await target.roles.remove(role.id);
                    await interaction.reply(`Removed ${role.toString()} from ${user.toString()}.`);
                }
                break;
            }
            case "lockdown": {
                if (!config.ownerRoleId) {
                    await interaction.reply({
                        content: "Set the owner role first with `/setup-owner-role`.",
                        ephemeral: true,
                    });
                    break;
                }
                const subcommand = interaction.options.getSubcommand();
                if (subcommand === "enable") {
                    await interaction.deferReply();
                    const { affectedRoleIds, previousRolePermissions } = await (0, utils_1.applyLockdownToGuild)(interaction.guild, config);
                    store.updateGuild(interaction.guild.id, (guildConfig) => {
                        guildConfig.lockdownEnabled = true;
                        guildConfig.lockdownRoleIds = affectedRoleIds;
                        guildConfig.lockdownRolePermissions = previousRolePermissions;
                    });
                    await interaction.editReply(`Lockdown enabled. Only ${interaction.guild.roles.cache
                        .get(config.ownerRoleId)
                        ?.toString() ?? "the owner role"} can properly use the server now.`);
                }
                else {
                    await interaction.deferReply();
                    await (0, utils_1.removeLockdownFromGuild)(interaction.guild, config);
                    store.updateGuild(interaction.guild.id, (guildConfig) => {
                        guildConfig.lockdownEnabled = false;
                        guildConfig.lockdownRoleIds = [];
                        guildConfig.lockdownRolePermissions = {};
                    });
                    await interaction.editReply("Lockdown disabled and previous lockdown overwrites were removed.");
                }
                break;
            }
            case "say": {
                const text = interaction.options.getString("text", true);
                const collectAttachments = interaction.options.getBoolean("collect_attachments") ?? false;
                if (!collectAttachments) {
                    if (!interaction.channel || !canSendMessages(interaction.channel)) {
                        await interaction.reply({
                            content: "This command needs to be used in a normal text channel.",
                            ephemeral: true,
                        });
                        break;
                    }
                    await interaction.channel.send(text);
                    await interaction.reply({ content: "Sent.", ephemeral: true });
                    break;
                }
                const key = getSayKey(interaction.guild.id, interaction.channelId, interaction.user.id);
                pendingSayUploads.set(key, {
                    authorId: interaction.user.id,
                    text,
                    expiresAt: Date.now() + 2 * 60 * 1000,
                });
                await interaction.reply({
                    content: "Send your next message in this channel with up to 25 attachments within 2 minutes, and I’ll repost them with your `/say` text.",
                    ephemeral: true,
                });
                break;
            }
            case "reaction-role": {
                const subcommand = interaction.options.getSubcommand();
                if (subcommand === "add") {
                    const guildId = interaction.guild.id;
                    const channel = interaction.options.getChannel("channel", true);
                    if (channel.type !== discord_js_1.ChannelType.GuildText) {
                        await interaction.reply({
                            content: "Pick a normal text channel for reaction roles.",
                            ephemeral: true,
                        });
                        break;
                    }
                    const messageId = interaction.options.getString("message_id", true);
                    const role = interaction.options.getRole("role", true);
                    const emoji = interaction.options.getString("emoji", true);
                    const textChannel = interaction.guild.channels.cache.get(channel.id);
                    if (!textChannel || !(0, utils_1.isTextChannel)(textChannel)) {
                        await interaction.reply({
                            content: "That channel could not be resolved as a text channel.",
                            ephemeral: true,
                        });
                        break;
                    }
                    const message = await textChannel.messages.fetch(messageId);
                    await message.react(emoji);
                    store.updateGuild(interaction.guild.id, (guildConfig) => {
                        const key = (0, utils_1.reactionRoleKey)(messageId, emoji);
                        guildConfig.reactionRoles = guildConfig.reactionRoles.filter((entry) => entry.key !== key);
                        guildConfig.reactionRoles.push({
                            key,
                            guildId,
                            channelId: textChannel.id,
                            messageId,
                            roleId: role.id,
                            emoji,
                        });
                    });
                    await interaction.reply(`Reaction role added. React with ${emoji} on that message to get ${role.toString()}.`);
                }
                else {
                    const messageId = interaction.options.getString("message_id", true);
                    const emoji = interaction.options.getString("emoji", true);
                    store.updateGuild(interaction.guild.id, (guildConfig) => {
                        guildConfig.reactionRoles = guildConfig.reactionRoles.filter((entry) => entry.key !== (0, utils_1.reactionRoleKey)(messageId, emoji));
                    });
                    await interaction.reply(`Removed the reaction role config for message \`${messageId}\`.`);
                }
                break;
            }
            case "welcome": {
                const subcommand = interaction.options.getSubcommand();
                if (subcommand === "setup") {
                    const channel = interaction.options.getChannel("channel", true);
                    const message = interaction.options.getString("message") ?? config_1.env.defaultWelcomeMessage;
                    const imageUrl = interaction.options.getString("image_url");
                    if (channel.type !== discord_js_1.ChannelType.GuildText) {
                        await interaction.reply({
                            content: "Pick a normal text channel for welcomes.",
                            ephemeral: true,
                        });
                        break;
                    }
                    store.updateGuild(interaction.guild.id, (guildConfig) => {
                        guildConfig.welcome.enabled = true;
                        guildConfig.welcome.channelId = channel.id;
                        guildConfig.welcome.message = message;
                        guildConfig.welcome.imageUrl = imageUrl;
                    });
                    await interaction.reply(`Welcome messages enabled in ${channel.toString()} with this template:\n${message}${imageUrl ? `\nImage/GIF: ${imageUrl}` : ""}`);
                }
                else {
                    store.updateGuild(interaction.guild.id, (guildConfig) => {
                        guildConfig.welcome.enabled = false;
                        guildConfig.welcome.channelId = null;
                        guildConfig.welcome.imageUrl = null;
                    });
                    await interaction.reply("Welcome messages disabled.");
                }
                break;
            }
            default:
                break;
        }
    }
    catch (error) {
        console.error(`Command failed: ${interaction.commandName}`, error);
        const message = error instanceof Error ? error.message : "Something went wrong while running that command.";
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: message, ephemeral: true });
        }
        else {
            await interaction.reply({ content: message, ephemeral: true });
        }
    }
});
client.on(discord_js_1.Events.GuildMemberAdd, async (member) => {
    const config = store.getGuild(member.guild.id);
    if (!config.welcome.enabled || !config.welcome.channelId) {
        return;
    }
    const channel = member.guild.channels.cache.get(config.welcome.channelId);
    if (!channel || !(0, utils_1.isTextChannel)(channel)) {
        return;
    }
    const content = (0, utils_1.formatWelcomeMessage)(config.welcome.message, member.toString(), member.guild.name);
    if (config.welcome.imageUrl) {
        const embed = new discord_js_1.EmbedBuilder().setImage(config.welcome.imageUrl);
        await channel.send({
            content,
            embeds: [embed],
        });
        return;
    }
    await channel.send(content);
});
async function handleReactionRole(guildMember, messageId, emoji, add) {
    const config = store.getGuild(guildMember.guild.id);
    const reactionRole = (0, utils_1.findReactionRole)(config, messageId, emoji);
    if (!reactionRole) {
        return;
    }
    if (add) {
        await guildMember.roles.add(reactionRole.roleId);
    }
    else {
        await guildMember.roles.remove(reactionRole.roleId);
    }
}
client.on(discord_js_1.Events.MessageReactionAdd, async (reaction, user) => {
    if (user.bot) {
        return;
    }
    const message = reaction.message.partial ? await reaction.message.fetch() : reaction.message;
    if (!message.guild) {
        return;
    }
    const member = await message.guild.members.fetch(user.id);
    const emoji = reaction.emoji.id
        ? `<:${reaction.emoji.name}:${reaction.emoji.id}>`
        : reaction.emoji.name;
    if (!emoji) {
        return;
    }
    try {
        await handleReactionRole(member, message.id, emoji, true);
    }
    catch (error) {
        console.error("Failed to add reaction role:", error);
    }
});
client.on(discord_js_1.Events.MessageReactionRemove, async (reaction, user) => {
    if (user.bot) {
        return;
    }
    const message = reaction.message.partial ? await reaction.message.fetch() : reaction.message;
    if (!message.guild) {
        return;
    }
    const member = await message.guild.members.fetch(user.id);
    const emoji = reaction.emoji.id
        ? `<:${reaction.emoji.name}:${reaction.emoji.id}>`
        : reaction.emoji.name;
    if (!emoji) {
        return;
    }
    try {
        await handleReactionRole(member, message.id, emoji, false);
    }
    catch (error) {
        const isUnknownMemberError = typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === discord_js_1.RESTJSONErrorCodes.UnknownMember;
        if (!isUnknownMemberError) {
            console.error("Failed to remove reaction role:", error);
        }
    }
});
client.login(config_1.env.token);
