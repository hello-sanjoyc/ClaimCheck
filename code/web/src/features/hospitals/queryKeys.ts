export const hospitalKeys = {
  all: ["hospitals"] as const,
  list: () => [...hospitalKeys.all, "list"] as const,
  detail: (hospitalId: string) => [...hospitalKeys.all, "detail", hospitalId] as const,
};
