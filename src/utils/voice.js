const {
  joinVoiceChannel,
  entersState,
  VoiceConnectionStatus,
} = require("@discordjs/voice");

// Entra numa call e espera a conexão ficar pronta.
// Retorna a conexão, ou null se não conseguir entrar.
async function connectToChannel(channel, client) {
  const connection = joinVoiceChannel({
    channelId: channel.id,
    guildId: channel.guild.id,
    adapterCreator: channel.guild.voiceAdapterCreator,
  });

  try {
    await entersState(connection, VoiceConnectionStatus.Ready, 20_000);
  } catch (error) {
    console.error(error);
    connection.destroy();
    return null;
  }

  if (!connection.listenerCount(VoiceConnectionStatus.Disconnected)) {
    // Se cair da call (ex.: alguém desconectou o bot), tenta reconectar;
    // se não conseguir em 5s, encerra a conexão.
    connection.on(VoiceConnectionStatus.Disconnected, async () => {
      try {
        await Promise.race([
          entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
          entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
        ]);
      } catch {
        connection.destroy();
      }
    });

    // Sem conexão, sem sequestro.
    connection.on(VoiceConnectionStatus.Destroyed, () => {
      client.sequestros.delete(channel.guild.id);
    });
  }

  return connection;
}

module.exports = { connectToChannel };
