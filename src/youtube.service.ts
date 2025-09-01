import { Injectable, NotFoundException } from '@nestjs/common';
import  ytdl from '@distube/ytdl-core';
import { Readable } from 'stream';

@Injectable()
export class YouTubeService {
    async download(url: string): Promise<{ videoUrl: string; title: string }> {
        if (!ytdl.validateURL(url)) {
            throw new NotFoundException('❌ Yaroqsiz YouTube link');
        }
        const info = await ytdl.getInfo(url);
        return {
            videoUrl: info.videoDetails.video_url, 
            title: info.videoDetails.title,
        };
    }

    async getStream(url: string): Promise<Readable> {
        if (!ytdl.validateURL(url)) {
            throw new NotFoundException('❌ Yaroqsiz YouTube link');
        }
        return ytdl(url, {
            filter: 'audioandvideo',
            quality: '18',
            highWaterMark: 1 << 25, 
        });
    }
}
