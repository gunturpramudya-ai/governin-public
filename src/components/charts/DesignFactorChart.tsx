"use client";

import React, { useEffect, useRef } from "react";
import * as echarts from "echarts";
import { ObjectiveTargetRecommendation } from "@/types/cobit";

export default function DesignFactorChart({
  recommendations,
}: {
  recommendations: ObjectiveTargetRecommendation[];
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    if (!chartRef.current) {
      chartRef.current = echarts.init(containerRef.current);
    }

    const chart = chartRef.current;
    const sorted = [...recommendations].sort(
      (a, b) => a.relativeImportance - b.relativeImportance
    );

    const yLabels = sorted.map((r) => `${r.objectiveId} (Lvl ${r.recommendedStrategicTarget})`);
    const barData = sorted.map((r) => {
      const lvl = r.recommendedStrategicTarget;
      const color =
        lvl === 5
          ? "#7c3aed"
          : lvl === 4
          ? "#4f46e5"
          : lvl === 3
          ? "#0284c7"
          : lvl === 2
          ? "#10b981"
          : "#64748b";
      return {
        value: r.relativeImportance,
        itemStyle: { color, borderRadius: [0, 6, 6, 0] },
      };
    });

    chart.setOption({
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: "#0f172a",
        borderColor: "#334155",
        textStyle: { color: "#f8fafc", fontSize: 12 },
      },
      grid: {
        left: 96,
        right: 28,
        top: 16,
        bottom: 28,
      },
      xAxis: {
        type: "value",
        min: -40,
        max: 100,
        splitLine: { lineStyle: { color: "#e2e8f0" } },
        axisLabel: { color: "#475569", fontSize: 11 },
      },
      yAxis: {
        type: "category",
        data: yLabels,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: "#cbd5e1" } },
        axisLabel: { color: "#1e293b", fontSize: 11, fontWeight: 700 },
      },
      series: [
        {
          name: "Relative Importance",
          type: "bar",
          barWidth: 13,
          data: barData,
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: { type: "dashed", color: "#94a3b8" },
            data: [
              { xAxis: 40, name: "Lvl 3" },
              { xAxis: 65, name: "Lvl 4" },
              { xAxis: 85, name: "Lvl 5" },
            ],
          },
        },
      ],
    });

    const onResize = () => chart.resize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [recommendations]);

  useEffect(() => {
    return () => {
      chartRef.current?.dispose();
      chartRef.current = null;
    };
  }, []);

  return <div ref={containerRef} className="w-full h-[540px]" />;
}
