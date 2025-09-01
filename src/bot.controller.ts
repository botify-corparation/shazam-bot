import { Controller } from "@nestjs/common";
import { EventPattern, Payload } from '@nestjs/microservices';
import { BotService } from "./bot.service";
@Controller('Shazam-bot')
export class BotController {
    constructor(private readonly botService: BotService) { }

    @EventPattern('start_observer_bots')
    async handleStartObserverBot(@Payload() data: { token: string, userId: number }) {

        await this.botService.startBot(data.token, data.userId);
    }
}



