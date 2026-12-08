const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");

// Outros bots que também têm a ficha limpa, pelo ID do usuário deles.
const CUMPLICES = [
  "411916947773587456", // Jockie Music#8158
].filter(Boolean);

// Quantas mensagens recentes olhar em cada canal.
const LIMITE_POR_CANAL = 1000;
// O Discord só apaga em lote mensagens com menos de 14 dias.
const QUATORZE_DIAS_MS = 14 * 24 * 60 * 60 * 1000;

// Busca, entre as últimas LIMITE_POR_CANAL do canal, as mensagens dos autores dados.
async function buscarMensagens(channel, autores) {
  const encontradas = [];
  let antes;
  let lidas = 0;
  while (lidas < LIMITE_POR_CANAL) {
    const lote = await channel.messages.fetch({ limit: 100, before: antes });
    if (lote.size === 0) break;
    lidas += lote.size;
    for (const msg of lote.values()) {
      if (autores.has(msg.author.id)) encontradas.push(msg);
    }
    antes = lote.last().id;
  }
  return encontradas;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("fichalimpa")
    .setDescription("Apaga todas as mensagens do jantabot (e cúmplices) no servidor 🔥"),
  async execute(interaction, client) {
    // Resposta só pra quem pediu: nenhuma evidência nova fica no canal.
    await interaction.deferReply({ ephemeral: true });

    const me = interaction.guild.members.me;
    let apagadas = 0;
    let canais = 0;
    let semPermissao = false;

    for (const channel of interaction.guild.channels.cache.values()) {
      if (!channel.isTextBased() || !channel.messages) continue;
      const perms = channel.permissionsFor(me);
      if (
        !perms?.has([
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.ReadMessageHistory,
        ])
      )
        continue;

      // Mensagens de outros bots só dá pra apagar com "Gerenciar mensagens".
      const podeGerenciar = perms.has(PermissionFlagsBits.ManageMessages);
      const autores = new Set([client.user.id]);
      if (podeGerenciar) CUMPLICES.forEach((id) => autores.add(id));
      else if (CUMPLICES.length) semPermissao = true;

      try {
        const alvo = await buscarMensagens(channel, autores);
        if (alvo.length === 0) continue;
        canais++;

        // Com "Gerenciar mensagens" dá pra apagar as recentes em lote (mais rápido).
        const agora = Date.now();
        const recentes = podeGerenciar
          ? alvo.filter((m) => agora - m.createdTimestamp < QUATORZE_DIAS_MS)
          : [];
        const resto = alvo.filter((m) => !recentes.includes(m));

        for (let i = 0; i < recentes.length; i += 100) {
          const apagou = await channel.bulkDelete(recentes.slice(i, i + 100), true);
          apagadas += apagou.size;
        }
        // O resto vai uma por uma.
        for (const msg of resto) {
          const ok = await msg.delete().then(() => true, () => false);
          if (ok) apagadas++;
        }
      } catch (error) {
        console.error(`Ficha limpa falhou em #${channel.name}:`, error.message);
      }
    }

    let resposta =
      apagadas === 0
        ? "Ficha já estava limpa. Nada a declarar. 😇"
        : `🔥 Ficha limpa: ${apagadas} mensagens apagadas em ${canais} canais. Nada aconteceu aqui.`;
    if (semPermissao) {
      resposta +=
        "\n⚠️ Em alguns canais não tenho **Gerenciar mensagens**, então lá só apaguei as minhas.";
    }
    await interaction.editReply(resposta);
  },
};
