const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { getVoiceConnection } = require("@discordjs/voice");
const { connectToChannel } = require("../../utils/voice");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("sequestro")
    .setDescription(
      "Entra na sua call e puxa pra ela quem entrar em qualquer call (de novo desliga)"
    ),
  async execute(interaction, client) {
    const { guildId } = interaction;

    // Já está sequestrando: rodar de novo desliga.
    if (client.sequestros.has(guildId)) {
      client.sequestros.delete(guildId);
      return interaction.reply("Sequestro encerrado, todos livres 🕊️");
    }

    const channel = interaction.member?.voice?.channel;
    if (!channel) {
      return interaction.reply({
        content: "Entra numa call primeiro!",
        ephemeral: true,
      });
    }

    const me = interaction.guild.members.me;
    if (!me.permissions.has(PermissionFlagsBits.MoveMembers)) {
      return interaction.reply({
        content:
          "Preciso da permissão **Mover membros** no servidor pra sequestrar.",
        ephemeral: true,
      });
    }

    await interaction.deferReply();

    const existing = getVoiceConnection(guildId);
    if (!existing || existing.joinConfig.channelId !== channel.id) {
      const connection = await connectToChannel(channel, client);
      if (!connection) {
        return interaction.editReply("Não consegui entrar na call 😢");
      }
    }

    client.sequestros.set(guildId, interaction.user.id);
    await interaction.editReply(
      `🚨 Sequestro ativado! Quem entrar em qualquer call vem parar em **${channel.name}**.`
    );
  },
};
