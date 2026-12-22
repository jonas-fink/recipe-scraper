// Monochrome Redukt-Glyphe (currentColor) für dezente Bild-Platzhalter und Wasserzeichen.
const BrandGlyph = ({ className = 'size-6' }: { className?: string }) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={className}
    >
        <path
            fill="currentColor"
            fillRule="evenodd"
            d="M18 14h19a10.5 10.5 0 0 1 0 21H25v13.5a1.5 1.5 0 0 1-1.5 1.5H18a1.5 1.5 0 0 1-1.5-1.5v-33A1.5 1.5 0 0 1 18 14Zm7 7.2v6.6h8.7a3.3 3.3 0 0 0 0-6.6H25Z"
        />
        <path fill="currentColor" d="M28 37.4h9.8L47.5 50h-9.8L28 37.4Z" />
    </svg>
);

export default BrandGlyph;
