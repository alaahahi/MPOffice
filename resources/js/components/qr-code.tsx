import qrcode from 'qrcode-generator';

export default function QrCode({ value, className }: { value: string; className?: string }) {
    const code = qrcode(0, 'M');
    code.addData(value);
    code.make();
    const size = code.getModuleCount();

    let path = '';
    for (let row = 0; row < size; row++) {
        for (let column = 0; column < size; column++) {
            if (code.isDark(row, column)) path += `M${column} ${row}h1v1h-1z`;
        }
    }

    return (
        <svg viewBox={`-2 -2 ${size + 4} ${size + 4}`} shapeRendering="crispEdges" className={className} role="img" aria-label="رمز الكتاب" data-value={value}>
            <path d={path} fill="#000" />
        </svg>
    );
}
