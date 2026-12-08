const { SlashCommandBuilder } = require("discord.js");
const { getVoiceConnection } = require("@discordjs/voice");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("leave")
    .setDescription("Sai da call"),
  async execute(interaction, client) {
    const connection = getVoiceConnection(interaction.guildId);
    if (!connection) {
      return interaction.reply({
        content: "Não estou em nenhuma call.",
        ephemeral: true,
      });
    }

    connection.destroy();
    await interaction.reply("Saí da call 👋");
  },
};
