export declare const TELEGRAM_SECRETS: readonly ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID"];
/** Comas, punto y coma o saltos de línea entre IDs. Ej: `123456,-987654321` */
export declare function parseTelegramChatIds(raw: string | undefined): string[];
/** IDs en secret (admins bootstrap + siempre reciben alertas). */
export declare function getTelegramAdminChatIds(): string[];
/** @deprecated Usar getAllTelegramNotificationChatIds(). */
export declare function getTelegramChatIds(): string[];
export declare function isTelegramAdminChatId(chatId: string): boolean;
export declare function getAllTelegramNotificationChatIds(): Promise<string[]>;
export declare function isTelegramConfigured(): Promise<boolean>;
export declare function isTelegramBotConfigured(): boolean;
/** Valida el header `x-telegram-trigger` contra un admin configurado. */
export declare function isTelegramTriggerAuthorized(key: string): boolean;
export declare function sendTelegramHtmlToSingleChat(chatId: string, text: string): Promise<boolean>;
export declare function sendTelegramHtml(text: string): Promise<boolean>;
//# sourceMappingURL=telegram.d.ts.map