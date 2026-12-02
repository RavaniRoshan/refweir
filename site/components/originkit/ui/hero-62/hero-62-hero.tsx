// Delivered by Originkit · stack: nextjs · styling: tailwind
/* eslint-disable */
// @ts-nocheck
"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import ChromaticDrift from "@/components/originkit/ui/hero-62/chromatic-drift"

const T = 195 // tile size in viewBox units (1 unit = 1px at the 2400px reference width)
// . empty  l "/" hatch  r "\" hatch  m fine mesh  v chevrons  C concentric block (drawn separately)
const MAP = ["l.l.rm.l.rll", ".l..CCC.ll.l", "l.rl.Cml.l.l", ".l.lr.vl.l.."]
const FILL: Record<string, string> = { l: "url(#hl)", r: "url(#hr)", m: "url(#mesh)", v: "url(#chev)" }

// One SVG body, used twice: grey on the page, white as the alpha mask that lets the drift through the lines only.
function gridSvg(stroke: string, mask: boolean, rows: number): string {
    const k = mask ? 2.4 : 1 // mask lines are thicker so the colour reads as solid
    let s =
        `<defs>` +
        `<pattern id="hl" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M-2,2 l4,-4 M0,8 l8,-8 M6,10 l4,-4" stroke="${stroke}" stroke-width="${1.4 * k}"/></pattern>` +
        `<pattern id="hr" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M-2,6 l4,4 M0,0 l8,8 M6,-2 l4,4" stroke="${stroke}" stroke-width="${1.4 * k}"/></pattern>` +
        `<pattern id="mesh" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0,7 L7,0 M0,0 L7,7" stroke="${stroke}" stroke-width="${0.7 * k}"/></pattern>` +
        `<pattern id="chev" width="16" height="8" patternUnits="userSpaceOnUse"><path d="M0,0 L8,8 L16,0" fill="none" stroke="${stroke}" stroke-width="${1.4 * k}"/></pattern>` +
        `<clipPath id="cblock"><rect x="${4 * T}" y="${T}" width="${3 * T}" height="${T}"/><rect x="${5 * T}" y="${2 * T}" width="${T}" height="${T}"/></clipPath>` +
        `</defs>`
    for (let r = 0; r < rows; r++)
        [...MAP[r % 4]].forEach((ch, c) => {
            if (ch === "C") { if (r < 4) return; ch = "l" } // concentric block only in the first band; below it the map repeats
            if (mask && ch === ".") return
            s += `<rect x="${c * T}" y="${r * T}" width="${T}" height="${T}" fill="${FILL[ch] ?? "#0a0a0a"}"/>`
        })
    s += `<g clip-path="url(#cblock)" fill="none" stroke="${stroke}" stroke-width="${1.4 * k}">`
    for (let h = 390; h > 0; h -= 8) s += `<rect x="${1150 - h}" y="${390 - h}" width="${2 * h}" height="${2 * h}"/>`
    return s + `</g>`
}

interface HeroProps {
    brand?: string
    drift?: boolean // Chromatic Drift glowing through the grid lines
}

export default function Hero({ brand = "refweir", drift = true }: HeroProps) {
    const frameRef = useRef<HTMLDivElement>(null)
    const gridRef = useRef<SVGSVGElement>(null)
    const [rows, setRows] = useState(4)
    const [gridH, setGridH] = useState<number | undefined>()

    useEffect(() => {
        const frame = frameRef.current
        if (!frame) return
        const layout = () => {
            const top = gridRef.current ? parseFloat(getComputedStyle(gridRef.current).top) : frame.clientWidth * 0.294 // the grid starts lower on phones
            const W = frame.clientWidth, tile = (W * 0.973) / 12, avail = frame.clientHeight - top
            const n = Math.max(1, Math.ceil(avail / tile)) // enough square rows to reach the bottom edge; overflow is clipped by the frame
            setRows(n)
            setGridH(n * tile)
        }
        const ro = new ResizeObserver(layout)
        ro.observe(frame)
        layout()
        return () => ro.disconnect()
    }, [])

    const view = `0 0 ${12 * T} ${rows * T}`
    const mask = `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}">${gridSvg("#fff", true, rows)}</svg>`)}")`

    return (
        <section className="hero">
            <div ref={frameRef} className="hero__frame">
                {drift && (
                    <div className="hero__drift" style={{ height: gridH, WebkitMaskImage: mask, maskImage: mask, WebkitMaskSize: "100% 100%", maskSize: "100% 100%", WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat" }}>
                        <ChromaticDrift speed={100} advanced={{ driftPct: 24, wobbleRate: 300 }} />
                    </div>
                )}
                <div className="hero__content">
                    <nav className="hero__nav">
                        <ul>
                            <li><a href="#walkthrough">Workflow</a></li>
                            <li><a href="#install">Install</a></li>
                            <li><a href="#enforcement">Leases</a></li>
                        </ul>
                        <Link className="hero__logo" href="/">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" aria-hidden>
                                <path d="M12 4 L4 19 L20 19 Z M12 13 L12 4 M12 13 L4 19 M12 13 L20 19" />
                                <g fill="currentColor" stroke="none">
                                    <circle cx="12" cy="4" r="1.9" /><circle cx="4" cy="19" r="1.9" /><circle cx="20" cy="19" r="1.9" /><circle cx="12" cy="13" r="1.9" />
                                </g>
                            </svg>
                            {brand}
                        </Link>
                        <ul>
                            <li><Link href="/docs/">Docs</Link></li>
                            <li><Link href="/changelog/">Changelog</Link></li>
                            <li>
                                <a href="https://github.com/RavaniRoshan/refweir" rel="noreferrer">
                                    GitHub
                                </a>
                            </li>
                        </ul>
                    </nav>
                    <h1 className="hero__title">
                        <span>Give agents</span>
                        <span>a branch.</span>
                        <span>Keep the merge.</span>
                    </h1>
                    <Link className="hero__cta" href="/docs/getting-started/">
                        Start the quickstart
                    </Link>
                    <svg ref={gridRef} className="hero__grid" style={{ height: gridH }} viewBox={view} preserveAspectRatio="xMinYMin meet" aria-hidden dangerouslySetInnerHTML={{ __html: gridSvg("#8a8a8a", false, rows) }} />
                </div>
            </div>
        </section>
    )
}
