import {
  ApplicationCommandOptionType,
  ChannelType,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";

const emojiOptionDescription = "Unicode emoji or custom emoji like <:name:id>";

export const commandBuilders = [
  new SlashCommandBuilder()
    .setName("setup-owner-role")
    .setDescription("Set the role that can fully control the server and bypass lockdown.")
    .addRoleOption((option) =>
      option
        .setName("role")
        .setDescription("Role that should be treated as the server owner role")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder()
    .setName("role")
    .setDescription("Give or remove a selected role from a selected user.")
    .addSubcommand((subcommand) =>
      subcommand
        .setName("give")
        .setDescription("Give a role to a user")
        .addUserOption((option) =>
          option.setName("user").setDescription("User to update").setRequired(true)
        )
        .addRoleOption((option) =>
          option.setName("role").setDescription("Role to give").setRequired(true)
        )
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("remove")
        .setDescription("Remove a role from a user")
        .addUserOption((option) =>
          option.setName("user").setDescription("User to update").setRequired(true)
        )
        .addRoleOption((option) =>
          option.setName("role").setDescription("Role to remove").setRequired(true)
        )
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
  new SlashCommandBuilder()
    .setName("lockdown")
    .setDescription("Lock or unlock the whole server for everyone except the owner role.")
    .addSubcommand((subcommand) =>
      subcommand.setName("enable").setDescription("Enable full server lockdown")
    )
    .addSubcommand((subcommand) =>
      subcommand.setName("disable").setDescription("Disable full server lockdown")
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder()
    .setName("say")
    .setDescription("Make the bot say something, with an optional upload handoff.")
    .addStringOption((option) =>
      option
        .setName("text")
        .setDescription("Text the bot should send")
        .setRequired(true)
    )
    .addBooleanOption((option) =>
      option
        .setName("collect_attachments")
        .setDescription("If true, the bot will wait for your next message and repost its attachments too")
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder()
    .setName("reaction-role")
    .setDescription("Attach or remove a reaction role from a message.")
    .addSubcommand((subcommand) =>
      subcommand
        .setName("add")
        .setDescription("Add a reaction role")
        .addChannelOption((option) =>
          option
            .setName("channel")
            .setDescription("Channel containing the target message")
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true)
        )
        .addStringOption((option) =>
          option
            .setName("message_id")
            .setDescription("ID of the message people should react to")
            .setRequired(true)
        )
        .addRoleOption((option) =>
          option
            .setName("role")
            .setDescription("Role to give when the emoji is added")
            .setRequired(true)
        )
        .addStringOption((option) =>
          option
            .setName("emoji")
            .setDescription(emojiOptionDescription)
            .setRequired(true)
        )
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName("remove")
        .setDescription("Remove a reaction role")
        .addStringOption((option) =>
          option
            .setName("message_id")
            .setDescription("ID of the configured message")
            .setRequired(true)
        )
        .addStringOption((option) =>
          option
            .setName("emoji")
            .setDescription(emojiOptionDescription)
            .setRequired(true)
        )
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
  new SlashCommandBuilder()
    .setName("welcome")
    .setDescription("Configure welcome messages.")
    .addSubcommand((subcommand) =>
      subcommand
        .setName("setup")
        .setDescription("Enable welcome messages in a channel")
        .addChannelOption((option) =>
          option
            .setName("channel")
            .setDescription("Channel to send welcome messages in")
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true)
        )
        .addStringOption((option) =>
          option
            .setName("message")
            .setDescription("Use {user} and {server} placeholders")
            .setRequired(false)
        )
        .addStringOption((option) =>
          option
            .setName("image_url")
            .setDescription("Optional direct image or GIF URL to send with the welcome")
            .setRequired(false)
        )
    )
    .addSubcommand((subcommand) =>
      subcommand.setName("disable").setDescription("Disable welcome messages")
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
].map((builder) => builder.toJSON());

export const attachmentOptionType = ApplicationCommandOptionType.Attachment;
