export type WelcomeConfig = {
  enabled: boolean;
  channelId: string | null;
  message: string;
  imageUrl: string | null;
};

export type ReactionRoleConfig = {
  key: string;
  guildId: string;
  channelId: string;
  messageId: string;
  roleId: string;
  emoji: string;
};

export type GuildConfig = {
  ownerRoleId: string | null;
  lockdownEnabled: boolean;
  lockdownRoleIds: string[];
  lockdownRolePermissions: Record<string, string>;
  welcome: WelcomeConfig;
  reactionRoles: ReactionRoleConfig[];
};

export type BotData = {
  guilds: Record<string, GuildConfig>;
};
