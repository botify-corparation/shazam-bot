// src/tiktok.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class TikTokService {
  private rapidApiKey = 'c7b2cd8218msh788916b2e05f012p1fab66jsnef6e152ad1fc'; // RapidAPI'dan olgan kaliting

  async download(url: string): Promise<{ videoUrl: string; audioUrl?: string; title?: string }> {
    try {
      const apiUrl = 'https://tiktok-video-no-watermark2.p.rapidapi.com/';
      const res = await axios.get(`${apiUrl}?url=${encodeURIComponent(url)}`, {
        headers: {
          'x-rapidapi-key': this.rapidApiKey,
          'x-rapidapi-host': 'tiktok-video-no-watermark2.p.rapidapi.com',
        },
      });

      const result = res.data;
      if (!result.data || !result.data.play) {
        throw new NotFoundException('TikTok videosini yuklab bo‘lmadi');
      }

      return {
        videoUrl: result.data.play,
        audioUrl: result.data.music,
        title: result.data.title || 'TikTok Video',
      };
    } catch (err) {
      console.error('TikTok download error:', err?.response?.data || err);
      throw new NotFoundException('TikTok videosini yuklab bo‘lmadi');
    }
  }
}
