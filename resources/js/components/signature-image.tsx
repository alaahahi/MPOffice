import { useId } from 'react';

/**
 * The MP's name picture, optionally shown in gold. The file itself is never changed:
 * the dark parts are painted gold as it is drawn, and a white background drops away.
 */
export default function SignatureImage({ src, alt, gold, className }: { src: string; alt: string; gold: boolean; className?: string }) {
    const id = useId();

    return (
        <>
            {gold && (
                <svg width="0" height="0" className="absolute" aria-hidden="true">
                    <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                        {/* Gold wherever it is dark, so a white background drops out. */}
                        <feColorMatrix
                            type="matrix"
                            values="0 0 0 0 0.659  0 0 0 0 0.51  0 0 0 0 0.165  -0.468 -1.573 -0.159 0 2.12"
                            result="ink"
                        />
                        {/* And only where the picture itself has something. */}
                        <feComposite in="ink" in2="SourceAlpha" operator="in" />
                    </filter>
                </svg>
            )}
            <img src={src} alt={alt} className={className} style={gold ? { filter: `url("#${id}")` } : undefined} />
        </>
    );
}
