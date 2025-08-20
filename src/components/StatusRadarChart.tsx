"use client"
import { Radar } from "react-chartjs-2"
import { Chart as ChartJS, RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend } from "chart.js"

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend)

type Props = {
    stats: {
        str: number
        agi: number
        int: number
        wis: number
        cha: number
        cre: number
    }
}

const STAT_INFO = {
    str: { name: "STR", fullName: "筋力", color: "#ef4444"},
    agi: { name: "AGI", fullName: "敏捷性", color: "#3b82f6"},
    int: { name: "INT", fullName: "知力", color: "#6366f1"},
    wis: { name: "WIS", fullName: "賢さ", color: "#10b981"},
    cha: { name: "CHA", fullName: "魅力", color: "#f59e0b"},
    cre: { name: "CRE", fullName: "創造性", color: "#a855f7"},
}

export default function StatusRadarChart({ stats }: Props) {
    const statKeys = Object.keys(STAT_INFO) as (keyof typeof STAT_INFO)[]
    const labels = statKeys.map((key) => STAT_INFO[key].name)
    const values = statKeys.map((key) => stats[key])

    const backgroundGradient = (ctx: any) => {
        const chart = ctx.chart
        const { ctx: context, chartArea } = chart
        if (!chartArea) return null

        const gradient = context.createRadialGradient(
            chart.width / 2,
            chart.height / 2,
            0,
            chart.width / 2,
            chart.height / 2,
            chart.width / 2,
        )
        gradient.addColorStop(0, "rgba(168,85,247,0.25)") // 中心 purple/25
        gradient.addColorStop(0.5, "rgba(59,130,246,0.15)") // 中間 blue/15
        gradient.addColorStop(1, "rgba(239,68,68,0.1)") // 外側 red/10
        return gradient
    }

    const data = {
        labels,
        datasets: [
            {
                label: "ステータス",
                data: values,
                backgroundColor: backgroundGradient,
                borderColor: "rgba(168,85,247,0.8)", // より目立つ境界線
                borderWidth: 3, // 境界線を太く
                pointBackgroundColor: statKeys.map((key) => STAT_INFO[key].color),
                pointBorderColor: "#1f2937",
                pointBorderWidth: 2, // ポイントの境界線を太く
                pointHoverRadius: 8, // ホバー時のサイズを大きく
                pointRadius: 6, // ポイントサイズを大きく
                pointHoverBorderWidth: 3,
            },
        ],
    }

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
            r: {
                angleLines: {
                    display: true,
                    color: "rgba(75,85,99,0.4)", // ダークテーマ用の角度線色に変更
                },
                grid: {
                    color: "rgba(75,85,99,0.3)", // ダークテーマ用のグリッド色に変更
                },
                suggestedMin: 0,
                suggestedMax: 100,
                pointLabels: {
                    font: { size: 14, weight: 600 as const },
                    color: (context: any) => {
                        const index = context.index
                        const statKey = statKeys[index]
                        return STAT_INFO[statKey].color
                    },
                },
                ticks: {
                    backdropColor: "transparent",
                    color: "#9ca3af", // ダークテーマ用の目盛り色に変更
                    font: { size: 10 },
                    stepSize: 20,
                },
            },
        },
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: "rgba(17,24,39,0.95)", // ダークテーマ用のツールチップ色に変更
                titleColor: "#f9fafb",
                bodyColor: "#f9fafb",
                borderColor: "rgba(168,85,247,0.6)",
                borderWidth: 1,
                cornerRadius: 8,
                displayColors: true,
                callbacks: {
                    title: (context: any) => {
                        const index = context[0].dataIndex
                        const statKey = statKeys[index]
                        return `${STAT_INFO[statKey].fullName}`
                    },
                    label: (context: any) => `値: ${context.parsed.r}`,
                },
            },
        },
    }

    return (
        <div className="w-full max-w-md mx-auto space-y-4 text-white rounded-xl">
            <div className="relative h-64 p-2 bg-gradient-to-br to-gray-900 rounded-xl border border-gray-700 shadow-lg">
                <Radar data={data} options={options} />
            </div>
            <div className="grid grid-cols-2 gap-2">
                {statKeys.map((key) => {
                    const stat = STAT_INFO[key]
                    const value = stats[key]
                    return (
                        <div
                            key={key}
                            className="flex items-center gap-2 p-2 rounded-lg border"
                            style={{ borderColor: `${stat.color}40` }}
                        >
                            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: stat.color }} />
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1">
                                    <span className="font-semibold text-xs text-white">{stat.name}</span>
                                </div>
                                <div className="text-xs text-gray-400 truncate">{stat.fullName}</div>
                            </div>
                            <div className="text-sm font-bold" style={{ color: stat.color }}>
                                {value}
                            </div>
                        </div>
                    )
                })}
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-3 bg-blue-900/30 rounded-lg border border-blue-700/30">
                    <div className="text-lg font-bold text-blue-400">
                        {Math.round(values.reduce((a, b) => a + b, 0) / values.length)}
                    </div>
                    <div className="text-xs text-blue-300">平均値</div>
                </div>
                <div className="p-3 bg-green-900/30 rounded-lg border border-green-700/30">
                    <div className="text-lg font-bold text-green-400">{Math.max(...values)}</div>
                    <div className="text-xs text-green-300">最高値</div>
                </div>
                <div className="p-3 bg-purple-900/30 rounded-lg border border-purple-700/30">
                    <div className="text-lg font-bold text-purple-400">{values.reduce((a, b) => a + b, 0)}</div>
                    <div className="text-xs text-purple-300">合計値</div>
                </div>
            </div>
        </div>
    )
}
