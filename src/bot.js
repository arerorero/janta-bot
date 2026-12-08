require("dotenv").config();
const { Client, Collection, GatewayIntentBits } = require("discord.js");
const fs = require("fs");

const { token } = process.env;
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates],
});
client.commands = new Collection();
client.buttons = new Collection();
client.commandArray = [];
client.sequestros = new Map(); // guildId -> id de quem ligou o /sequestro
client.aniquilando = new Set(); // ids de quem está sendo aniquilado agora

const functionsFolders = fs.readdirSync("./src/functions");
for (const folder of functionsFolders) {
  const functionsFiles = fs
    .readdirSync(`./src/functions/${folder}`)
    .filter((file) => file.endsWith(".js"));
  for (const file of functionsFiles)
    require(`./functions/${folder}/${file}`)(client);
}

client.handleEvents();
client.handleCommands();
client.handleComponents();
client.login(token);
