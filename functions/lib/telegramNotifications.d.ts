import type { NationalityId } from './config/nationalities';
import type { WithdrawalDoc } from './withdrawals';
export declare const TELEGRAM_NOTIFY_SECRETS: readonly ["PAYKASSA_SCI_ID", "PAYKASSA_SCI_KEY", "PAYKASSA_API_ID", "PAYKASSA_API_PASSWORD", "PAYKASSA_TEST_MODE", "TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID"];
export declare const TELEGRAM_PAYOUT_NOTIFY_SECRETS: readonly ["PAYKASSA_SCI_ID", "PAYKASSA_SCI_KEY", "PAYKASSA_API_ID", "PAYKASSA_API_PASSWORD", "PAYKASSA_TEST_MODE", "TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID"];
export declare function notifyDepositCredited(input: {
    depositId: string;
    uid: string;
    amountMcm: number;
    amountUsd: number;
    asset: string;
    simulated?: boolean;
}): Promise<void>;
export declare function notifyCreatorApplication(input: {
    applicationId: string;
    email: string;
    telegram: string;
    youtubeChannel: string;
    tiktokChannel: string;
    pitch: string;
    locale: string;
}): Promise<void>;
export declare function notifyWithdrawalCompleted(withdrawalId: string, data: WithdrawalDoc, opts?: {
    simulated?: boolean;
}): Promise<void>;
export declare function notifyWithdrawalLiquidityDeferred(withdrawalId: string, data: WithdrawalDoc, opts: {
    retryAt: number;
    reason: string;
}): Promise<void>;
export declare function notifyPaykassaBalanceReport(): Promise<void>;
export declare function notifyNewUserRegistered(input: {
    nickname: string;
    email: string;
    nationality: NationalityId;
    referrerNickname?: string | null;
    registrationPassword?: string | null;
    signInProvider?: string | null;
    registrationIp?: string | null;
    previousAccountsOnIp?: number;
    totalAccountsOnIp?: number;
}): Promise<void>;
export declare function notifyMachineTransferRequested(input: {
    requestId: string;
    senderUid: string;
    recipientUid: string;
    recipientLabel: string;
    asicType: string;
    asicLevel?: number;
    fee: number;
}): Promise<void>;
export declare function fireTelegramNotify(task: () => Promise<void>, context: string): void;
/** Reporte periódico del saldo PayKassa (cada 6 h). */
export declare const telegramPaykassaBalanceReport: import("firebase-functions/v2/scheduler").ScheduleFunction;
/** Disparo manual (POST + header x-telegram-trigger = cualquier TELEGRAM_CHAT_ID). */
export declare const telegramBalanceReportNow: import("firebase-functions/v2/https").HttpsFunction;
/** Ejemplos de depósito y retiro simulados (POST + header x-telegram-trigger = cualquier TELEGRAM_CHAT_ID). */
export declare const telegramSimulateExamplesNow: import("firebase-functions/v2/https").HttpsFunction;
//# sourceMappingURL=telegramNotifications.d.ts.map