import {
    Injectable,
    Logger,
    NotFoundException,
    OnModuleInit,
} from '@nestjs/common';
import { Telegraf, Context } from 'telegraf';
import { PrismaService } from './prisma/prisma.service';
import fetch from 'node-fetch';
import { GetMeResult } from './bot.interface';
import { VideoDownloaderService } from './video-downloader.service';
import { Message } from 'telegraf/typings/core/types/typegram';
import { YouTubeService } from './youtube.service';

@Injectable()
export class BotService implements OnModuleInit {
    private readonly logger = new Logger(BotService.name);
    private bots: Map<string, Telegraf<Context>> = new Map();

    constructor(
        private readonly prisma: PrismaService,
        private videoDownloaderService: VideoDownloaderService,
        private youtubeService: YouTubeService
    ) { }

    async onModuleInit() {
        const botModel = await this.prisma.botModel.findUnique({
            where: { name: 'shazam bot' },
        });

        if (!botModel) {
            throw new NotFoundException('❌ Bot modeli topilmadi');
        }

        const userBots = await this.prisma.userBot.findMany({
            where: {
                botModelId: botModel.id,
                isActive: true,
            },
        });

        await Promise.all(
            userBots.map(async (userBot) => {
                if (this.bots.has(userBot.botToken)) {
                    this.logger.warn(`⚠️ Bot allaqachon ishga tushgan: ${userBot.botToken}`);
                    return;
                }
                try {
                    await this.setupBot(userBot.botToken, userBot.userId, userBot.id);
                } catch (err) {
                    this.logger.warn(`❌ Token ishlamadi (${userBot.botToken}): ${err.message}`);
                    await this.prisma.botTokenLog.create({
                        data: {
                            botToken: userBot.botToken,
                            isValid: false,
                            userId: userBot.userId,
                            invalidReason: err.message,
                        },
                    });
                }
            }),
        );

        this.logger.log(`🔄 Jami ishga tushgan botlar: ${this.bots.size}`);
    }

    async startBot(token: string, userId: number) {
        if (this.bots.has(token)) {
            this.logger.warn(`⚠️ Bot allaqachon ishlayapti: ${token}`);
            return;
        }

        const existingLog = await this.prisma.botTokenLog.findFirst({
            where: { botToken: token },
        });

        if (!existingLog) {
            await this.prisma.botTokenLog.create({
                data: {
                    botToken: token,
                    isValid: true,
                    userId,
                },
            });
        }

        try {
            await this.setupBot(token, userId);
            this.logger.log('✅ Yangi bot token ishga tushdi');
        } catch (err) {
            throw new NotFoundException('Bot token xato yoki bloklangan!');
        }
    }

    private async setupBot(token: string, userId: number, userBotId?: number) {
        const bot = new Telegraf(token);

        bot.catch(async (err) => {
            this.logger.error(`Polling error: ${err}`);
            try {
                await bot.stop();
                this.logger.warn(`♻️ ${token} qayta ishga tushmoqda...`);
                await bot.launch();
            } catch (e) {
                this.logger.error(`Botni qayta ishga tushirishda xato: ${e}`);
            }
        });

        this.bots.set(token, bot);

        const res = await fetch(`https://api.telegram.org/bot${token}/getMe`);
        const data = (await res.json()) as GetMeResult;

        if (!data.ok) {
            throw new NotFoundException('Bot token xato yoki bloklangan!');
        }

        this.logger.log(`🤖 ${data.result.username} BOT ishga tushirish jarayonida`);
        bot.start(async (ctx) => {
            await ctx.reply(
                `<b>👋 Assalomu alaykum!</b>\n\n` +
                `📹 Iltimos, faqat <b>TikTok</b>, <b>Instagram</b> yoki <b>YouTube</b> link yuboring.\n` +
                `⚠️ Videoning hajmi <b>50 MB dan oshmasin</b>, aks holda Telegram yuklay olmaydi.`,
                { parse_mode: 'HTML' }
            );
        });
        bot.on('text', async (ctx: Context) => {
            try {
                if (!('text' in ctx.message!)) return;
                const text = ctx.message!.text.trim();

                if (
                    !text.includes('instagram.com') &&
                    !text.includes('tiktok.com') &&
                    !text.includes('youtube.com') &&
                    !text.includes('youtu.be')
                ) {
                    return ctx.reply('<b>❌ Faqat TikTok, Instagram yoki YouTube link yuboring.</b>', {
                        parse_mode: 'HTML',
                    });
                }

                const { videoUrl, title } = await this.videoDownloaderService.download(text);

                if (!videoUrl) {
                    return ctx.reply('<i>❌ Kechirasiz, video topilmadi. Iltimos, boshqa biror linkni yuboring.</i>', {
                        parse_mode: 'HTML',
                    });
                }

                if (text.includes('youtube.com') || text.includes('youtu.be')) {
                    const stream = await this.youtubeService.getStream(text);
                    return ctx.replyWithVideo({ source: stream }, { caption: `🎬 ${title}` });
                }

                await ctx.replyWithVideo({ url: videoUrl }, { caption: `🎬 ${title}` });

            } catch (err) {
                this.logger.warn(`Xabarni qayta ishlashda xato: ${err.message}`);
                await ctx.reply('<i>❌ Kechirasiz, yuklab bo‘lmadi. Iltimos, qayta urinib ko‘ring.</i>', {
                    parse_mode: 'HTML',
                });
            }
        });




        await bot.launch();
        this.logger.log(`✅ ${token} BOT ishga tushdi`);

        if (userBotId) {
            await this.prisma.userBot.update({
                where: { id: userBotId },
                data: { status: 'ACTIVE' },
            });
        }
    }
}
