import { describe, expect, it } from "vitest";
import {
  createClientSchema,
  resetClientPasswordSchema,
  toggleClientStatusSchema,
} from "@/features/clients/schemas";

describe("client management schemas", () => {
  it("validates createClientSchema", () => {
    expect(
      createClientSchema.safeParse({
        name: "Acme Contact",
        email: "contact@acme.com",
        company: "Acme Corp",
        telegramHandle: "@acmereddit",
        temporaryPassword: "TempPassword123!",
      }).success
    ).toBe(true);

    expect(
      createClientSchema.safeParse({
        name: "A",
        email: "bad-email",
        temporaryPassword: "short",
      }).success
    ).toBe(false);
  });

  it("validates toggleClientStatusSchema and resetClientPasswordSchema", () => {
    const validUuid = "11111111-1111-4111-8111-111111111111";
    expect(
      toggleClientStatusSchema.safeParse({
        clientId: validUuid,
        isActive: false,
      }).success
    ).toBe(true);

    expect(
      resetClientPasswordSchema.safeParse({
        clientId: validUuid,
        temporaryPassword: "NewTempPassword1!",
      }).success
    ).toBe(true);
  });
});
