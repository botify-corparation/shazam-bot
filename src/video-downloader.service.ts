import { Injectable, BadRequestException } from '@nestjs/common';
import { InstagramService } from './instagram.service';
import { TikTokService } from './tiktok.service';
import { YouTubeService } from './youtube.service';

@Injectable()
export class VideoDownloaderService {
  constructor(
    private readonly instagramService: InstagramService,
    private readonly tiktokService: TikTokService,
    private readonly youtubeService: YouTubeService,
  ) {}

  async download(url: string) {
    if (url.includes('instagram.com')) {
      return await this.instagramService.download(url);
    }

    if (url.includes('tiktok.com')) {
      return await this.tiktokService.download(url);
    }

    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      return await this.youtubeService.download(url);
    }

    throw new BadRequestException('❌ Faqat TikTok, Instagram yoki YouTube link yuboring!');
  }
}
