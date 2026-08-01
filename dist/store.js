"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JsonStore = void 0;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const config_1 = require("./config");
const defaultGuildConfig = () => ({
    ownerRoleId: null,
    lockdownEnabled: false,
    lockdownRoleIds: [],
    lockdownRolePermissions: {},
    welcome: {
        enabled: false,
        channelId: null,
        message: config_1.env.defaultWelcomeMessage,
        imageUrl: null,
    },
    reactionRoles: [],
});
class JsonStore {
    filePath;
    data;
    constructor(filePath = config_1.env.dataPath) {
        this.filePath = filePath;
        this.data = this.load();
    }
    load() {
        const dir = node_path_1.default.dirname(this.filePath);
        node_fs_1.default.mkdirSync(dir, { recursive: true });
        if (!node_fs_1.default.existsSync(this.filePath)) {
            const initialData = { guilds: {} };
            node_fs_1.default.writeFileSync(this.filePath, JSON.stringify(initialData, null, 2));
            return initialData;
        }
        const raw = node_fs_1.default.readFileSync(this.filePath, "utf8");
        const parsed = JSON.parse(raw);
        return {
            guilds: parsed.guilds ?? {},
        };
    }
    save() {
        node_fs_1.default.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
    }
    getGuild(guildId) {
        if (!this.data.guilds[guildId]) {
            this.data.guilds[guildId] = defaultGuildConfig();
            this.save();
        }
        const guild = this.data.guilds[guildId];
        guild.welcome ??= {
            enabled: false,
            channelId: null,
            message: config_1.env.defaultWelcomeMessage,
            imageUrl: null,
        };
        guild.welcome.imageUrl ??= null;
        guild.reactionRoles ??= [];
        guild.lockdownRoleIds ??= [];
        guild.lockdownRolePermissions ??= {};
        guild.ownerRoleId ??= null;
        guild.lockdownEnabled ??= false;
        guild.welcome.message ||= config_1.env.defaultWelcomeMessage;
        return guild;
    }
    updateGuild(guildId, updater) {
        const guild = this.getGuild(guildId);
        updater(guild);
        this.save();
    }
}
exports.JsonStore = JsonStore;
