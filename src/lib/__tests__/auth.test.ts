import { describe, expect, it } from "vitest";
import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import {
  authenticateDepartmentAccount,
  createSessionToken,
  DEFAULT_SHARED_PASSWORD,
  DEPARTMENT_ACCOUNTS,
  isGovernanceOperator,
  verifySessionToken,
} from "../auth";
import { ENTERPRISE_CHARTER_UNITS } from "../seed-data";

describe("Pluggable Profile Multi-Department Authentication & Governance Authority", () => {
  it("maps every seeded organization unit to a valid login account", () => {
    expect(ENTERPRISE_CHARTER_UNITS.length).toBeGreaterThanOrEqual(15);
    const accountCodes = DEPARTMENT_ACCOUNTS.map((a) => a.unitCode);

    for (const unit of ENTERPRISE_CHARTER_UNITS) {
      expect(accountCodes).toContain(unit.code);
    }
  });

  it("authenticates Governance Operator by Unit Code and Email in active profile", async () => {
    const govCode = ACTIVE_ORG_PROFILE.governanceUnitCode;
    const govAccount = DEPARTMENT_ACCOUNTS.find((a) => a.unitCode === govCode)!;
    const qaCode = ACTIVE_ORG_PROFILE.qaUnitCode;

    const byCode = authenticateDepartmentAccount(govCode, DEFAULT_SHARED_PASSWORD);
    expect(byCode).not.toBeNull();
    expect(byCode?.unitCode).toBe(govCode);
    expect(isGovernanceOperator(byCode?.role)).toBe(true);

    const byEmail = authenticateDepartmentAccount(
      govAccount.email,
      DEFAULT_SHARED_PASSWORD
    );
    expect(byEmail?.unitCode).toBe(govCode);

    const qaUser = authenticateDepartmentAccount(qaCode, DEFAULT_SHARED_PASSWORD);
    expect(qaUser?.role).toBe("DEPT_RESPONDENT");
    expect(isGovernanceOperator(qaUser?.role)).toBe(false);

    const token = await createSessionToken(byCode!);
    const decoded = await verifySessionToken(token);
    expect(decoded?.unitCode).toBe(govCode);
  });
});
