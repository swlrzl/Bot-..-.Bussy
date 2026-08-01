"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LOCKDOWN_DENY = void 0;
exports.isTextChannel = isTextChannel;
exports.supportsPermissionOverwrites = supportsPermissionOverwrites;
exports.hasOwnerRole = hasOwnerRole;
exports.canUseBot = canUseBot;
exports.formatWelcomeMessage = formatWelcomeMessage;
exports.reactionRoleKey = reactionRoleKey;
exports.findReactionRole = findReactionRole;
exports.applyLockdownToGuild = applyLockdownToGuild;
exports.removeLockdownFromGuild = removeLockdownFromGuild;
exports.firstAttachmentBatch = firstAttachmentBatch;
exports.chunkAttachments = chunkAttachments;
const discord_js_1 = require("discord.js");
exports.LOCKDOWN_DENY = [
    discord_js_1.PermissionsBitField.Flags.SendMessages,
    discord_js_1.PermissionsBitField.Flags.SendMessagesInThreads,
    discord_js_1.PermissionsBitField.Flags.CreatePublicThreads,
    discord_js_1.PermissionsBitField.Flags.CreatePrivateThreads,
    discord_js_1.PermissionsBitField.Flags.AddReactions,
    discord_js_1.PermissionsBitField.Flags.Connect,
    discord_js_1.PermissionsBitField.Flags.Speak,
    discord_js_1.PermissionsBitField.Flags.Stream,
    discord_js_1.PermissionsBitField.Flags.UseApplicationCommands,
    discord_js_1.PermissionsBitField.Flags.CreateInstantInvite,
    discord_js_1.PermissionsBitField.Flags.ChangeNickname,
    discord_js_1.PermissionsBitField.Flags.UseExternalEmojis,
    discord_js_1.PermissionsBitField.Flags.UseExternalStickers,
    discord_js_1.PermissionsBitField.Flags.AttachFiles,
    discord_js_1.PermissionsBitField.Flags.EmbedLinks,
];
function isTextChannel(channel) {
    return (channel.type === discord_js_1.ChannelType.GuildText ||
        channel.type === discord_js_1.ChannelType.GuildAnnouncement);
}
function supportsPermissionOverwrites(channel) {
    return "permissionOverwrites" in channel;
}
function hasOwnerRole(member, config) {
    return !!config.ownerRoleId && member.roles.cache.has(config.ownerRoleId);
}
function canUseBot(member, config) {
    if (config.ownerRoleId) {
        return hasOwnerRole(member, config);
    }
    return member.permissions.has(discord_js_1.PermissionsBitField.Flags.Administrator);
}
function formatWelcomeMessage(template, userMention, serverName) {
    return template.replaceAll("{user}", userMention).replaceAll("{server}", serverName);
}
function reactionRoleKey(messageId, emoji) {
    return `${messageId}:${emoji}`;
}
function findReactionRole(config, messageId, emoji) {
    const key = reactionRoleKey(messageId, emoji);
    return config.reactionRoles.find((entry) => entry.key === key);
}
async function applyLockdownToGuild(guild, config) {
    const ownerRoleId = config.ownerRoleId;
    const affectedRoleIds = new Set();
    const previousRolePermissions = {};
    for (const role of guild.roles.cache.values()) {
        if (role.managed || role.id === guild.roles.everyone.id) {
            continue;
        }
        if (ownerRoleId && role.id === ownerRoleId) {
            continue;
        }
        previousRolePermissions[role.id] = role.permissions.bitfield.toString();
        affectedRoleIds.add(role.id);
        await role.setPermissions([], "Server lockdown enabled");
    }
    for (const channel of guild.channels.cache.values()) {
        if (!supportsPermissionOverwrites(channel)) {
            continue;
        }
        const overwrites = [];
        overwrites.push({
            id: guild.roles.everyone.id,
            deny: exports.LOCKDOWN_DENY,
        });
        affectedRoleIds.add(guild.roles.everyone.id);
        for (const role of guild.roles.cache.values()) {
            if (role.managed || role.id === guild.roles.everyone.id) {
                continue;
            }
            if (ownerRoleId && role.id === ownerRoleId) {
                continue;
            }
            overwrites.push({
                id: role.id,
                deny: exports.LOCKDOWN_DENY,
            });
            affectedRoleIds.add(role.id);
        }
        await channel.permissionOverwrites.set(overwrites);
    }
    return {
        affectedRoleIds: Array.from(affectedRoleIds),
        previousRolePermissions,
    };
}
async function removeLockdownFromGuild(guild, config) {
    const configuredRoleIds = new Set(config.lockdownRoleIds);
    for (const roleId of configuredRoleIds) {
        const role = guild.roles.cache.get(roleId);
        const previousBitfield = config.lockdownRolePermissions[roleId];
        if (!role || !previousBitfield) {
            continue;
        }
        await role.setPermissions(BigInt(previousBitfield), "Server lockdown disabled");
    }
    for (const channel of guild.channels.cache.values()) {
        if (!supportsPermissionOverwrites(channel)) {
            continue;
        }
        const removable = channel.permissionOverwrites.cache.filter((overwrite) => configuredRoleIds.has(overwrite.id));
        if (removable.size === 0) {
            continue;
        }
        const promises = removable.map((overwrite) => overwrite.delete("Lockdown disabled"));
        await Promise.all(promises);
    }
}
function firstAttachmentBatch(attachments) {
    return attachments.map((attachment) => attachment.url).slice(0, 25);
}
function chunkAttachments(urls, size = 10) {
    const chunks = [];
    for (let index = 0; index < urls.length; index += size) {
        chunks.push(urls.slice(index, index + size));
    }
    return chunks;
}
