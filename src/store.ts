import fs from "node:fs";
import path from "node:path";
import { env } from "./config";
import type { BotData, GuildConfig } from "./types";

const defaultGuildConfig = (): GuildConfig => ({
  ownerRoleId: null,
  lockdownEnabled: false,
  lockdownRoleIds: [],
  lockdownRolePermissions: {},
  welcome: {
    enabled: false,
    channelId: null,
    message: env.defaultWelcomeMessage,
    imageUrl: null,
  },
  reactionRoles: [],
});

export class JsonStore {
  private readonly filePath: string;
  private data: BotData;

  constructor(filePath = env.dataPath) {
    this.filePath = filePath;
    this.data = this.load();
  }

  private load(): BotData {
    const dir = path.dirname(this.filePath);
    fs.mkdirSync(dir, { recursive: true });

    if (!fs.existsSync(this.filePath)) {
      const initialData: BotData = { guilds: {} };
      fs.writeFileSync(this.filePath, JSON.stringify(initialData, null, 2));
      return initialData;
    }

    const raw = fs.readFileSync(this.filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<BotData>;
    return {
      guilds: parsed.guilds ?? {},
    };
  }

  private save() {
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
  }

  getGuild(guildId: string): GuildConfig {
    if (!this.data.guilds[guildId]) {
      this.data.guilds[guildId] = defaultGuildConfig();
      this.save();
    }

    const guild = this.data.guilds[guildId];
    guild.welcome ??= {
      enabled: false,
      channelId: null,
      message: env.defaultWelcomeMessage,
      imageUrl: null,
    };
    guild.welcome.imageUrl ??= null;
    guild.reactionRoles ??= [];
    guild.lockdownRoleIds ??= [];
    guild.lockdownRolePermissions ??= {};
    guild.ownerRoleId ??= null;
    guild.lockdownEnabled ??= false;
    guild.welcome.message ||= env.defaultWelcomeMessage;

    return guild;
  }

  updateGuild(guildId: string, updater: (config: GuildConfig) => void) {
    const guild = this.getGuild(guildId);
    updater(guild);
    this.save();
  }
}
