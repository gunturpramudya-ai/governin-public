import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import { describe, expect, it } from "vitest";
import {
  COBIT_2019_40_OBJECTIVES,
  inferDomainFromObjectiveId,
  normalizeQuestionInput,
  sanitizeActivityCode,
} from "../question-bank";

describe("COBIT 2019 Web Question Bank Normalizer & 40-Objective Catalog", () => {
  it("contains all 40 official COBIT 2019 governance and management objectives", () => {
    expect(COBIT_2019_40_OBJECTIVES.length).toBe(40);
    expect(inferDomainFromObjectiveId("edm01")).toBe("EDM");
    expect(inferDomainFromObjectiveId("apo14")).toBe("APO");
    expect(inferDomainFromObjectiveId("bai06")).toBe("BAI");
    expect(inferDomainFromObjectiveId("dss05")).toBe("DSS");
    expect(inferDomainFromObjectiveId("mea03")).toBe("MEA");
  });

  it("sanitizes activity codes and normalizes multi-line evidence items", () => {
    const cleanCode = sanitizeActivityCode("bai06.04.c01!@#", "BAI06");
    expect(cleanCode).toBe("BAI06.04.C01");

    const normalized = normalizeQuestionInput({
      objectiveId: "APO14",
      functionalScopeId: "FUNC_DATA_GOV",
      targetOrgCodes: ["grc", "GRC", "sec"],
      translatedPrompt:
        "Apakah kebijakan retensi & penghapusan data pribadi telah diuji berkala?",
      evidenceItems: "SOP Retensi Data\nLog Penghapusan Data\n",
      targetLevel: 3,
    });

    expect(normalized.objectiveId).toBe("APO14");
    expect(normalized.domain).toBe("APO");
    expect(normalized.targetOrgCodes).toEqual(["GRC", "SEC"]);
    expect(normalized.evidenceItems).toEqual([
      "SOP Retensi Data",
      "Log Penghapusan Data",
    ]);
    expect(normalized.targetLevel).toBe(3);
  });
});
