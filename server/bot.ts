import { Client, GatewayIntentBits, Partials, Message, SlashCommandBuilder, REST, Routes, Interaction } from "discord.js";
import { createWorker } from "tesseract.js";
import { analyzeText } from "./openai";
import { storage } from "./storage";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Message, Partials.Channel],
});

client.once("ready", () => {
  console.log(`Logged in as ${client.user?.tag}!`);
  registerSlashCommands();
});

client.on("interactionCreate", async (interaction: Interaction) => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "scan") {
    await interaction.deferReply();
    try {
      const daysOld = interaction.options.getInteger("days") || 7;
      const scanned = await scanOldMessages(interaction.channelId!, daysOld);
      await interaction.editReply({
        content: `✅ Scanned last ${daysOld} days\nFound & processed: ${scanned} images`,
      });
    } catch (error) {
      await interaction.editReply({
        content: `❌ Error: ${error instanceof Error ? error.message : "Failed to scan"}`,
      });
    }
  }

  if (interaction.commandName === "scans") {
    await interaction.deferReply();
    try {
      const scans = await storage.getScans();
      const recent = scans.slice(0, 10);
      const scamCount = scans.filter((s) => s.isScam).length;
      const totalCount = scans.length;

      const embed = {
        title: "🛡️ Scam Detection Report",
        description: `Total Scans: ${totalCount}\nScams Detected: ${scamCount}`,
        fields: recent.map((scan) => ({
          name: `Scan #${scan.id} ${scan.isScam ? "🚨" : "✅"}`,
          value: `Confidence: ${scan.confidence}%\n${scan.analysisResult?.substring(0, 50) || "No analysis"}`,
        })),
        color: 0xff0000,
      };

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      await interaction.editReply({
        content: `❌ Error: ${error instanceof Error ? error.message : "Failed to fetch scans"}`,
      });
    }
  }

  if (interaction.commandName === "scan-all") {
    await interaction.deferReply();
    try {
      const guild = interaction.guild;
      if (!guild) {
        return await interaction.editReply({ content: "❌ Not in a guild" });
      }

      const channels = await guild.channels.fetch();
      let totalScanned = 0;
      const daysOld = interaction.options.getInteger("days") || 7;

      for (const [, channel] of channels) {
        if (channel && "messages" in channel) {
          try {
            const scanned = await scanOldMessages(channel.id, daysOld);
            totalScanned += scanned;
          } catch (err) {
            console.error(`Failed to scan ${channel.name}:`, err);
          }
        }
      }

      await interaction.editReply({
        content: `✅ Scanned all channels (last ${daysOld} days)\nTotal images processed: ${totalScanned}`,
      });
    } catch (error) {
      await interaction.editReply({
        content: `❌ Error: ${error instanceof Error ? error.message : "Failed to scan all channels"}`,
      });
    }
  }
});

client.on("messageCreate", async (message: Message) => {
  if (message.author.bot) return;

  // Check for image attachments
  const imageAttachment = message.attachments.find((att) =>
    att.contentType?.startsWith("image/")
  );

  if (imageAttachment) {
    await processImage(message, imageAttachment.url);
  }
});

async function processImage(message: Message, imageUrl: string) {
  try {
    // 1. OCR with Tesseract
    const worker = await createWorker('eng');
    const { data: { text } } = await worker.recognize(imageUrl);
    await worker.terminate();

    if (!text || text.trim().length < 5) return;

    // 2. Analyze with Cloudflare AI
    const analysis = await analyzeText(text);

    // 3. Log to DB
    const scan = await storage.createScan({
      imageUrl: imageUrl,
      extractedText: text,
      analysisResult: analysis.explanation,
      isScam: analysis.isScam,
      confidence: analysis.confidence,
      channelId: message.channelId,
      guildId: message.guildId,
    });

    // 4. Delete message if scam detected
    if (analysis.isScam && analysis.confidence >= 80) {
      console.log(`[BOT] Scam detected with ${analysis.confidence}% confidence. Attempting deletion...`);
      try {
        const guild = message.guild;
        const botMember = guild?.members.me;
        const hasPermission = botMember?.permissions.has("ManageMessages");

        if (hasPermission && message.deletable) {
          await message.delete();
          console.log(`[BOT] Successfully deleted message ${message.id}`);
          await message.channel.send({
            content: `🛡️ **Scam Auto-Removed** (ID: ${scan.id})\nConfidence: ${analysis.confidence}%\nReason: ${analysis.explanation}`,
          });
        } else {
          console.log(`[BOT] Cannot delete message ${message.id}. Permission: ${hasPermission}, Deletable: ${message.deletable}`);
          await message.reply({
            content: `⚠️ **Potential Scam Detected**\nConfidence: ${analysis.confidence}%\nReason: ${analysis.explanation}\n*Note: I lack "Manage Messages" permission to auto-remove.*`,
          });
        }
      } catch (deleteError) {
        console.error("[BOT] Could not delete message:", deleteError);
      }
    } else {
      console.log(`[BOT] Analysis complete: isScam=${analysis.isScam}, confidence=${analysis.confidence}. No deletion required.`);
    }
  } catch (error) {
    console.error("Error processing image:", error);
  }
}

export async function scanOldMessages(
  channelId: string,
  daysOld: number = 7
): Promise<number> {
  const channel = await client.channels.fetch(channelId).catch(() => null);
  if (!channel || !("messages" in channel)) {
    throw new Error("Invalid channel or cannot access messages");
  }

  const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);
  let scanned = 0;
  let lastId: string | undefined;

  // Fetch messages in batches
  while (true) {
    const options = { limit: 100 } as any;
    if (lastId) options.before = lastId;

    const messages = await channel.messages.fetch(options).catch(() => null);
    if (!messages || messages.size === 0) break;

    for (const msg of messages.values()) {
      if (msg.createdAt < cutoffDate) return scanned;

      const imageAttachment = msg.attachments.find((att) =>
        att.contentType?.startsWith("image/")
      );

      if (imageAttachment) {
        await processImage(msg, imageAttachment.url);
        scanned++;
      }

      lastId = msg.id;
    }
  }

  return scanned;
}

async function registerSlashCommands() {
  if (!process.env.DISCORD_TOKEN || !client.user) return;

  const commands = [
    new SlashCommandBuilder()
      .setName("scan")
      .setDescription("Scan channel for old scam images")
      .addIntegerOption((option) =>
        option
          .setName("days")
          .setDescription("Scan last N days (default: 7)")
          .setRequired(false)
      ),
    new SlashCommandBuilder()
      .setName("scan-all")
      .setDescription("Scan all server channels for old scam images")
      .addIntegerOption((option) =>
        option
          .setName("days")
          .setDescription("Scan last N days (default: 7)")
          .setRequired(false)
      ),
    new SlashCommandBuilder()
      .setName("scans")
      .setDescription("Show recent scam detection report"),
  ];

  const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);

  try {
    console.log("Registering slash commands...");
    await rest.put(Routes.applicationCommands(client.user.id), {
      body: commands.map((cmd) => cmd.toJSON()),
    });
    console.log("Slash commands registered!");
  } catch (error) {
    console.error("Failed to register slash commands:", error);
  }
}

export function startBot() {
  if (!process.env.DISCORD_TOKEN) {
    console.log("DISCORD_TOKEN not set, skipping bot startup");
    return;
  }
  client.login(process.env.DISCORD_TOKEN);
}
