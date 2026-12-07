import { describe, expect, it } from "vitest";
import {
  buildNavigationGroups,
  evaluateCapaDueStatus,
  humanizeAuditAction,
} from "../ux-helpers";

describe("UX Information Architecture, CAPA Urgency & Audit Label Helpers", () => {
  it("classifies CAPA due dates into OVERDUE, DUE_SOON, ON_TRACK, and CLOSED accurately", () => {
    const overdue = evaluateCapaDueStatus("2026-12-01", "OPEN", "2026-12-07");
    expect(overdue.urgency).toBe("OVERDUE");
    expect(overdue.daysDiff).toBe(-6);

    const dueSoon = evaluateCapaDueStatus("2026-12-14", "IN_PROGRESS", "2026-12-07");
    expect(dueSoon.urgency).toBe("DUE_SOON");
    expect(dueSoon.daysDiff).toBe(7);

    const onTrack = evaluateCapaDueStatus("2027-02-15", "OPEN", "2026-12-07");
    expect(onTrack.urgency).toBe("ON_TRACK");

    const closed = evaluateCapaDueStatus("2026-11-01", "VERIFIED_CLOSED", "2026-12-07");
    expect(closed.urgency).toBe("CLOSED");
  });

  it("prioritizes Workspace Unit Saya first for 1st-line respondents and Dashboard first for operators", () => {
    const respondentGroups = buildNavigationGroups(
      "DEPT_RESPONDENT",
      "GRC",
      "SK-DIR/010/IX/2026"
    );
    expect(respondentGroups).toHaveLength(4);
    expect(respondentGroups[0].items[0].href).toBe("/my-unit");

    const adminGroups = buildNavigationGroups(
      "GOV_POLICY_ADMIN",
      "GRC",
      "SK-DIR/010/IX/2026"
    );
    expect(adminGroups[0].items[0].href).toBe("/");
  });

  it("translates technical audit log codes into clear Indonesian descriptions", () => {
    expect(humanizeAuditAction("VERIFY_INTERVIEW_SCORE")).toBe(
      "Verifikasi Skor Wawancara"
    );
    expect(humanizeAuditAction("CUSTOM_NEW_EVENT")).toBe("CUSTOM NEW EVENT");
  });
});
