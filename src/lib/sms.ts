// SMS sending abstraction for OTP codes.
//
// No SMS provider is contracted yet, so the default "console" provider only
// logs the code on the server (development). To connect a real provider
// (e.g. Solapi), implement SmsProvider here, select it with SMS_PROVIDER,
// and read its API keys from environment variables. Nothing else changes:
// auth code calls sendOtpSms() only.

export interface SmsProvider {
  sendOtp(phone: string, code: string): Promise<void>;
}

const consoleProvider: SmsProvider = {
  async sendOtp(phone, code) {
    console.log(`[sms:console] OTP for ${phone}: ${code}`);
  },
};

export function getSmsProvider(): SmsProvider {
  const name = process.env.SMS_PROVIDER ?? "console";
  switch (name) {
    case "console":
      return consoleProvider;
    default:
      throw new Error(
        `SMS_PROVIDER=${name} is not implemented yet. Add a provider in src/lib/sms.ts.`,
      );
  }
}

export async function sendOtpSms(phone: string, code: string) {
  await getSmsProvider().sendOtp(phone, code);
}
