/** Smooth area line. Values run oldest to newest, drawn right to left to match the RTL layout. */
export default function Sparkline({ values, className }: { values: number[]; className?: string }) {
    const max = Math.max(...values, 1);
    const points = values.map((v, i) => [100 - (i / Math.max(values.length - 1, 1)) * 100, 36 - (v / max) * 32]);

    const line = points.reduce((d, [x, y], i) => {
        if (i === 0) return `M${x} ${y}`;
        const [px, py] = points[i - 1];
        const mid = (px + x) / 2;
        return `${d}C${mid} ${py} ${mid} ${y} ${x} ${y}`;
    }, '');

    return (
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" className={className} aria-hidden="true">
            <path d={`${line}L0 40L100 40Z`} fill="currentColor" opacity={0.14} />
            <path d={line} fill="none" stroke="currentColor" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
        </svg>
    );
}
