import { Client, GatewayIntentBits, Partials, Message } from "discord.js";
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
    if (analysis.isScam && analysis.confidence > 80) {
      try {
        await message.delete();
        await message.channel.send({
          content: `⚠️ **Scam Detected & Removed** (ID: ${scan.id})\nConfidence: ${analysis.confidence}%\nReason: ${analysis.explanation}`,
        });
      } catch (deleteError) {
        console.error("Could not delete message:", deleteError);
        await message.reply({
          content: `⚠️ **Potential Scam Detected**\nConfidence: ${analysis.confidence}%\nReason: ${analysis.explanation}`,
        });
      }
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

export function startBot() {
  if (!process.env.DISCORD_TOKEN) {
    console.log("DISCORD_TOKEN not set, skipping bot startup");
    return;
  }
  client.login(process.env.DISCORD_TOKEN);
}
