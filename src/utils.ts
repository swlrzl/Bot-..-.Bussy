import {
  ChannelType,
  Collection,
  Guild,
  GuildBasedChannel,
  GuildMember,
  NonThreadGuildBasedChannel,
  OverwriteResolvable,
  PermissionsBitField,
  TextChannel,
} from "discord.js";
import type { GuildConfig, ReactionRoleConfig } from "./types";

export const LOCKDOWN_DENY = [
  PermissionsBitField.Flags.SendMessages,
  PermissionsBitField.Flags.SendMessagesInThreads,
  PermissionsBitField.Flags.CreatePublicThreads,
  PermissionsBitField.Flags.CreatePrivateThreads,
  PermissionsBitField.Flags.AddReactions,
  PermissionsBitField.Flags.Connect,
  PermissionsBitField.Flags.Speak,
  PermissionsBitField.Flags.Stream,
  PermissionsBitField.Flags.UseApplicationCommands,
  PermissionsBitField.Flags.CreateInstantInvite,
  PermissionsBitField.Flags.ChangeNickname,
  PermissionsBitField.Flags.UseExternalEmojis,
  PermissionsBitField.Flags.UseExternalStickers,
  PermissionsBitField.Flags.AttachFiles,
  PermissionsBitField.Flags.EmbedLinks,
];

export function isTextChannel(channel: GuildBasedChannel): channel is TextChannel {
  return (
    channel.type === ChannelType.GuildText ||
    channel.type === ChannelType.GuildAnnouncement
  );
}

export function supportsPermissionOverwrites(
  channel: GuildBasedChannel
): channel is NonThreadGuildBasedChannel {
  return "permissionOverwrites" in channel;
}

export function hasOwnerRole(member: GuildMember, config: GuildConfig): boolean {
  return !!config.ownerRoleId && member.roles.cache.has(config.ownerRoleId);
}

export function canUseBot(member: GuildMember, config: GuildConfig): boolean {
  if (config.ownerRoleId) {
    return hasOwnerRole(member, config);
  }

  return member.permissions.has(PermissionsBitField.Flags.Administrator);
}

export function formatWelcomeMessage(
  template: string,
  userMention: string,
  serverName: string
) {
  return template.replaceAll("{user}", userMention).replaceAll("{server}", serverName);
}

export function reactionRoleKey(messageId: string, emoji: string) {
  return `${messageId}:${emoji}`;
}

export function findReactionRole(
  config: GuildConfig,
  messageId: string,
  emoji: string
): ReactionRoleConfig | undefined {
  const key = reactionRoleKey(messageId, emoji);
  return config.reactionRoles.find((entry) => entry.key === key);
}

export async function applyLockdownToGuild(guild: Guild, config: GuildConfig) {
  const ownerRoleId = config.ownerRoleId;
  const affectedRoleIds = new Set<string>();
  const previousRolePermissions: Record<string, string> = {};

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

    const overwrites: OverwriteResolvable[] = [];

    overwrites.push({
      id: guild.roles.everyone.id,
      deny: LOCKDOWN_DENY,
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
        deny: LOCKDOWN_DENY,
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

export async function removeLockdownFromGuild(guild: Guild, config: GuildConfig) {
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

    const removable = channel.permissionOverwrites.cache.filter((overwrite) =>
      configuredRoleIds.has(overwrite.id)
    );

    if (removable.size === 0) {
      continue;
    }

    const promises = removable.map((overwrite) => overwrite.delete("Lockdown disabled"));
    await Promise.all(promises);
  }
}

export function firstAttachmentBatch(
  attachments: Collection<string, { url: string }>
): string[] {
  return attachments.map((attachment) => attachment.url).slice(0, 25);
}

export function chunkAttachments(urls: string[], size = 10): string[][] {
  const chunks: string[][] = [];

  for (let index = 0; index < urls.length; index += size) {
    chunks.push(urls.slice(index, index + size));
  }

  return chunks;
}
