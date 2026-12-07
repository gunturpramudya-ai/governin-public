import { describe, expect, it } from "vitest";
import {
  authenticateDepartmentAccount,
  createSessionToken,
  DEFAULT_SHARED_PASSWORD,
  DEPARTMENT_ACCOUNTS,
  isGovernanceOperator,
  verifySessionToken,
} from "../auth";
import { ENTERPRISE_CHARTER_UNITS } from "../seed-data";

const REQUIRED_PUBLIC_UNIT_CODES = [
  "STR",
  "SME",
  "ARC",
  "COM",
  "OPD",
  "QAE",
  "GRC",
  "PKI",
  "TRB",
  "SEC",
  "DEV",
  "DLV",
  "PRT",
  "PUB",
  "ENT",
  "MKT",
  "DIR",
];

describe("Public Sandbox Multi-Department Authentication & Governance Authority", () => {
  it("contains all 17 generic enterprise unit codes and sandbox accounts", () => {
    const seededCodes = ENTERPRISE_CHARTER_UNITS.map((u) => u.code);
    const accountCodes = DEPARTMENT_ACCOUNTS.map((a) => a.unitCode);

    for (const code of REQUIRED_PUBLIC_UNIT_CODES) {
      expect(seededCodes).toContain(code);
      expect(accountCodes).toContain(code);
    }
  });

  it("authenticates directly by Unit Code (e.g. GRC, TRB, QAE) as well as Sandbox Email", async () => {
    const byCode = authenticateDepartmentAccount("GRC", DEFAULT_SHARED_PASSWORD);
    expect(byCode).not.toBeNull();
    expect(byCode?.unitCode).toBe("GRC");
    expect(isGovernanceOperator(byCode?.role)).toBe(true);

    const byEmail = authenticateDepartmentAccount(
      "grc@nusantaradigital.example",
      DEFAULT_SHARED_PASSWORD
    );
    expect(byEmail?.unitCode).toBe("GRC");

    const tribeUser = authenticateDepartmentAccount("trb", DEFAULT_SHARED_PASSWORD);
    expect(tribeUser?.unitCode).toBe("TRB");

    const qaeUser = authenticateDepartmentAccount("QAE", DEFAULT_SHARED_PASSWORD);
    expect(qaeUser?.role).toBe("DEPT_RESPONDENT");
    expect(isGovernanceOperator(qaeUser?.role)).toBe(false);

    const token = await createSessionToken(byCode!);
    const decoded = await verifySessionToken(token);
    expect(decoded?.unitCode).toBe("GRC");
  });
});
