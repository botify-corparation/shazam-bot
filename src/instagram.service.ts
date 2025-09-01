import { instagramGetUrl } from 'instagram-url-direct';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class InstagramService {
    async download(url: string): Promise<{ videoUrl: string; audioUrl?: string; title?: string }> {
        const result = await instagramGetUrl(url);

        if (!result || !result.url_list?.length) {
            throw new NotFoundException('Instagram videosini yuklab bo‘lmadi');
        }

        return {
            videoUrl: result.url_list[0],
            audioUrl: undefined, // Instagram API faqat video beradi
            title: 'Instagram Video',
        };
    }
}
