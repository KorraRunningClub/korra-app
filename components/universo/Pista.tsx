// Pista de atletismo vista de cima, bem apagada no fundo da Minha área.
export function Pista() {
  return (
    <svg className="uni-pista" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <filter id="uniGrao" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves={2} seed={4} />
          <feColorMatrix values="0 0 0 0 .55  0 0 0 0 .28  0 0 0 0 .2  0 0 0 .9 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <radialGradient id="uniLuz" cx=".5" cy=".75" r=".6"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <mask id="uniMask"><rect width="1600" height="900" fill="url(#uniLuz)" /></mask>
      </defs>
      <g mask="url(#uniMask)">
        <path fillRule="evenodd" fill="#7a3f30" d="M-88 640 a888 298 0 1 0 1776 0 a888 298 0 1 0 -1776 0 Z M280 640 a520 170 0 1 0 1040 0 a520 170 0 1 0 -1040 0 Z" />
        <path fillRule="evenodd" fill="#000" filter="url(#uniGrao)" d="M-88 640 a888 298 0 1 0 1776 0 a888 298 0 1 0 -1776 0 Z M280 640 a520 170 0 1 0 1040 0 a520 170 0 1 0 -1040 0 Z" />
        <ellipse cx="800" cy="640" rx="508" ry="164" fill="#1c3a1e" fillOpacity=".9" />
        <ellipse cx="800" cy="640" rx="520" ry="170" fill="none" stroke="#E9E8D6" strokeOpacity="0.55" strokeWidth="2.2" /><ellipse cx="800" cy="640" rx="566" ry="186" fill="none" stroke="#E9E8D6" strokeOpacity="0.32" strokeWidth="1.3" /><ellipse cx="800" cy="640" rx="612" ry="202" fill="none" stroke="#E9E8D6" strokeOpacity="0.32" strokeWidth="1.3" /><ellipse cx="800" cy="640" rx="658" ry="218" fill="none" stroke="#E9E8D6" strokeOpacity="0.32" strokeWidth="1.3" /><ellipse cx="800" cy="640" rx="704" ry="234" fill="none" stroke="#E9E8D6" strokeOpacity="0.32" strokeWidth="1.3" /><ellipse cx="800" cy="640" rx="750" ry="250" fill="none" stroke="#E9E8D6" strokeOpacity="0.32" strokeWidth="1.3" /><ellipse cx="800" cy="640" rx="796" ry="266" fill="none" stroke="#E9E8D6" strokeOpacity="0.32" strokeWidth="1.3" /><ellipse cx="800" cy="640" rx="842" ry="282" fill="none" stroke="#E9E8D6" strokeOpacity="0.32" strokeWidth="1.3" /><ellipse cx="800" cy="640" rx="888" ry="298" fill="none" stroke="#E9E8D6" strokeOpacity="0.55" strokeWidth="2.2" />
        <g fill="#E9E8D6" fillOpacity=".5"><rect x="830" y="810" width="8" height="8" /><rect x="838" y="818" width="8" height="8" /><rect x="830" y="826" width="8" height="8" /><rect x="838" y="834" width="8" height="8" /><rect x="830" y="842" width="8" height="8" /><rect x="838" y="850" width="8" height="8" /><rect x="830" y="858" width="8" height="8" /><rect x="838" y="866" width="8" height="8" /><rect x="830" y="874" width="8" height="8" /><rect x="838" y="882" width="8" height="8" /><rect x="830" y="890" width="8" height="8" /><rect x="838" y="898" width="8" height="8" /><rect x="830" y="906" width="8" height="8" /><rect x="838" y="914" width="8" height="8" /><rect x="830" y="922" width="8" height="8" /><rect x="838" y="930" width="8" height="8" /></g>
        <line x1="830" y1="810" x2="830" y2="938" stroke="#E9E8D6" strokeOpacity=".6" strokeWidth="2.5" />
      </g>
    </svg>
  );
}
