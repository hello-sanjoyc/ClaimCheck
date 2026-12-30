let forceErrors = process.env.NEXT_PUBLIC_MOCK_FORCE_ERRORS === "true";

export const isForcingErrors = () => forceErrors;
export const setForcingErrors = (value: boolean) => {
  forceErrors = value;
};

export function mockDelayMs(): number {
  const fixed = process.env.NEXT_PUBLIC_MOCK_DELAY_MS;
  if (fixed) return Number(fixed);
  return 300 + Math.floor(Math.random() * 500);
}
