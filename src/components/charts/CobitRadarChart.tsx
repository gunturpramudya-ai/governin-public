"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as echarts from "echarts";
import { AssessmentRecord } from "@/context/GovernanceStore";

export default function CobitRadarChart({
  records,
}: {
  records: AssessmentRecord[];
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);

  // Aggregate by unique objectiveId so shared COBIT objectives never duplicate radar axes
  const aggregated = useMemo(() => {
    const map = new Map<
      string,
      {
        objectiveId: string;
        domain: string;
        claimSum: number;
        verSum: number;
        count: number;
      }
    >();

    for (const r of records) {
      const existing = map.get(r.objectiveId);
      if (existing) {
        existing.claimSum += r.claimScore;
        existing.verSum += r.verifiedScore;
        existing.count += 1;
      } else {
        map.set(r.objectiveId, {
          objectiveId: r.objectiveId,
          domain: r.domain,
          claimSum: r.claimScore,
          verSum: r.verifiedScore,
          count: 1,
        });
      }
    }

    return Array.from(map.values()).map((item) => ({
      objectiveId: item.objectiveId,
      domain: item.domain,
      claimAvg: Number((item.claimSum / item.count).toFixed(1)),
      verifiedAvg: Number((item.verSum / item.count).toFixed(1)),
    }));
  }, [records]);

  useEffect(() => {
    if (!containerRef.current) return;
    if (!chartRef.current) {
      chartRef.current = echarts.init(containerRef.current);
    }

    const chart = chartRef.current;
    const indicators = aggregated.map((r) => ({
      name: `${r.objectiveId}`,
      max: 100,
    }));

    const claimValues = aggregated.map((r) => r.claimAvg);
    const verifiedValues = aggregated.map((r) => r.verifiedAvg);
    const targetValues = aggregated.map(() => 85.1);

    chart.setOption({
      tooltip: {
        trigger: "item",
        backgroundColor: "#0f172a",
        borderColor: "#334155",
        textStyle: { color: "#f8fafc", fontSize: 12 },
      },
      legend: {
        bottom: 0,
        itemGap: 18,
        textStyle: { color: "#475569", fontSize: 11, fontWeight: 600 },
        data: [
          "Klaim Pra-Survei",
          "Verifikasi Wawancara",
          "Ambang Lulus Level (>85%)",
        ],
      },
      radar: {
        radius: "64%",
        center: ["50%", "46%"],
        splitNumber: 4,
        axisName: {
          color: "#334155",
          fontSize: 10,
          fontWeight: 700,
        },
        splitArea: {
          areaStyle: {
            color: ["#ffffff", "#f8fafc", "#f1f5f9", "#e2e8f0"].reverse(),
          },
        },
        splitLine: { lineStyle: { color: "#cbd5e1" } },
        axisLine: { lineStyle: { color: "#cbd5e1" } },
        indicator:
          indicators.length > 0
            ? indicators
            : [{ name: "COBIT", max: 100 }],
      },
      series: [
        {
          type: "radar",
          symbolSize: 5,
          data: [
            {
              value: claimValues,
              name: "Klaim Pra-Survei",
              lineStyle: { width: 2, color: "#6366f1", type: "dashed" },
              itemStyle: { color: "#6366f1" },
              areaStyle: { color: "rgba(99, 102, 241, 0.10)" },
            },
            {
              value: verifiedValues,
              name: "Verifikasi Wawancara",
              lineStyle: { width: 2.5, color: "#0ea5e9" },
              itemStyle: { color: "#0284c7" },
              areaStyle: { color: "rgba(14, 165, 233, 0.24)" },
            },
            {
              value: targetValues,
              name: "Ambang Lulus Level (>85%)",
              symbol: "none",
              lineStyle: { width: 1.5, color: "#10b981", type: "dotted" },
              itemStyle: { color: "#10b981" },
            },
          ],
        },
      ],
    });

    const handleResize = () => chart.resize();
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [aggregated]);

  useEffect(() => {
    return () => {
      chartRef.current?.dispose();
      chartRef.current = null;
    };
  }, []);

  return <div ref={containerRef} className="w-full h-[360px]" />;
}
