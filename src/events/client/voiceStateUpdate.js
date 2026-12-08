const { getVoiceConnection } = require("@discordjs/voice");

module.exports = {
  name: "voiceStateUpdate",
  async execute(oldState, newState, client) {
    const guildId = newState.guild.id;
    const sequestrador = client.sequestros.get(guildId);
    if (!sequestrador) return;

    // Só sequestra enquanto o bot estiver na call.
    const connection = getVoiceConnection(guildId);
    if (!connection) {
      client.sequestros.delete(guildId);
      return;
    }
    const destino = connection.joinConfig.channelId;

    // Só interessa quem acabou de entrar numa call (ou trocou de call).
    if (!newState.channelId || newState.channelId === oldState.channelId) return;
    if (newState.channelId === destino) return;
    // Quem está sendo aniquilado fica com o /aniquila.
    if (client.aniquilando.has(newState.id)) return;
    // O jantabot não puxa a si mesmo.
    if (newState.id === client.user.id) return;

    try {
      await newState.setChannel(destino, "Sequestrado pelo jantabot");
      console.log(`Sequestrei ${newState.member.user.tag} 🍤`);
    } catch (error) {
      console.error(`Não consegui sequestrar ${newState.member.user.tag}:`, error.message);
    }
  },
};
