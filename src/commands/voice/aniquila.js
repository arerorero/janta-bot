const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
} = require("discord.js");

const DURACAO_MS = 15_000;
const INTERVALO_MS = 700;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

module.exports = {
  data: new SlashCommandBuilder()
    .setName("aniquila")
    .setDescription("Joga alguém entre duas calls vazias por 15 segundos 💀")
    .addUserOption((option) =>
      option
        .setName("vitima")
        .setDescription("Quem vai ser aniquilado")
        .setRequired(true)
    ),
  async execute(interaction, client) {
    const vitima = interaction.options.getMember("vitima");
    if (!vitima?.voice?.channel) {
      return interaction.reply({
        content: "Essa pessoa não está em nenhuma call.",
        ephemeral: true,
      });
    }
    if (client.aniquilando.has(vitima.id)) {
      return interaction.reply({
        content: `${vitima} já está sendo aniquilado!`,
        ephemeral: true,
      });
    }

    const me = interaction.guild.members.me;
    if (!me.permissions.has(PermissionFlagsBits.MoveMembers)) {
      return interaction.reply({
        content: "Preciso da permissão **Mover membros** no servidor pra aniquilar.",
        ephemeral: true,
      });
    }

    // Calls vazias em que o bot consegue colocar gente.
    const vazias = interaction.guild.channels.cache.filter(
      (channel) =>
        (channel.type === ChannelType.GuildVoice ||
          channel.type === ChannelType.GuildStageVoice) &&
        channel.members.size === 0 &&
        channel.permissionsFor(me).has([
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.Connect,
          PermissionFlagsBits.MoveMembers,
        ])
    );
    if (vazias.size < 2) {
      return interaction.reply({
        content: "Preciso de pelo menos duas calls vazias pra aniquilar alguém.",
        ephemeral: true,
      });
    }

    const [callA, callB] = vazias.random(2);
    const origem = vitima.voice.channel;

    client.aniquilando.add(vitima.id);
    await interaction.reply(`💀 Aniquilando ${vitima}...`);

    const fim = Date.now() + DURACAO_MS;
    let proxima = callA;
    try {
      while (Date.now() < fim) {
        // Se a vítima saiu de todas as calls, não dá mais pra mover.
        if (!vitima.voice.channelId) break;
        await vitima.voice.setChannel(proxima, "Aniquilado pelo jantabot");
        proxima = proxima.id === callA.id ? callB : callA;
        await sleep(INTERVALO_MS);
      }
      // Devolve a vítima pra call de onde ela veio.
      if (vitima.voice.channelId) {
        await vitima.voice.setChannel(origem, "Fim da aniquilação");
      }
    } catch (error) {
      console.error(`Erro ao aniquilar ${vitima.user.tag}:`, error.message);
    } finally {
      client.aniquilando.delete(vitima.id);
    }

    await interaction.editReply(`☠️ ${vitima} foi aniquilado.`).catch(() => {});
  },
};
