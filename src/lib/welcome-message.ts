export function stripWelcomeMessageLabel(message: string): string {
  return message.replace(/^\s*WELCOME MESSAGE[ \t]*(?:\r?\n|$)\s*/, "");
}
