export declare function isValidTelegramChatId(value: string): boolean;
export declare function getTelegramSubscriberChatIds(): Promise<string[]>;
export declare function addTelegramSubscriber(chatId: string, addedByChatId: string): Promise<{
    ok: true;
    chatIds: string[];
} | {
    ok: false;
    error: string;
}>;
export declare function removeTelegramSubscriber(chatId: string): Promise<{
    ok: true;
    chatIds: string[];
} | {
    ok: false;
    error: string;
}>;
//# sourceMappingURL=telegramSubscribers.d.ts.map