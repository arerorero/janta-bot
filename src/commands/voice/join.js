const { SlashCommandBuilder } = require("discord.js");
const { getVoiceConnection } = require("@discordjs/voice");
const { connectToChannel } = require("../../utils/voice");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("join")
    .setDescription("Entra na call em que você está"),
  async execute(interaction, client) {
    const channel = interaction.member?.voice?.channel;
    if (!channel) {
      return interaction.reply({
        content: "Entra numa call primeiro!",
        ephemeral: true,
      });
    }

    const existing = getVoiceConnection(interaction.guildId);
    if (existing && existing.joinConfig.channelId === channel.id) {
      return interaction.reply({
        content: `Já estou em **${channel.name}**!`,
        ephemeral: true,
      });
    }

    await interaction.deferReply();

    const connection = await connectToChannel(channel, client);
    if (!connection) {
      return interaction.editReply("Não consegui entrar na call 😢");
    }

    await interaction.editReply(`Entrei em **${channel.name}** 🍤`);
  },
};
