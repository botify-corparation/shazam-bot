import { Controller, Module } from '@nestjs/common';
import { BotService } from './bot.service';
import { PrismaModule } from './prisma/prisma.module';
import { BotController } from './bot.controller';
import { VideoDownloaderService } from './video-downloader.service';
import { InstagramService } from './instagram.service';
import { TikTokService } from './tiktok.service';
import { YouTubeService } from './youtube.service';

@Module({
  imports: [PrismaModule],
  controllers: [BotController],
  providers: [BotService, VideoDownloaderService, InstagramService,TikTokService,YouTubeService],
})
export class AppModule { }
