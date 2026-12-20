import { SparklesIcon, QrIcon, LayersIcon, TextScanIcon } from './Icons.jsx'
import './TrustStrip.css'

const ITEMS = [
  {
    icon: SparklesIcon,
    title: 'AI-powered analysis',
    text: 'Explainable suspiciousness scoring',
  },
  {
    icon: QrIcon,
    title: 'Typography analysis',
    text: 'Safe checks of embedded links',
  },
  {
    icon: LayersIcon,
    title: 'Tampering detection',
    text: 'Image forensics on edited regions',
  },
  {
    icon: TextScanIcon,
    title: 'OCR field matching',
    text: 'Name, course, ID and date review',
  },
]

export default function TrustStrip() {
  return (
    <div className="trust">
      <div className="container">
        <p className="trust-label">Built for institutions that screen certificates at scale</p>
        <ul className="trust-list">
          {ITEMS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="trust-item">
              <span className="trust-icon">
                <Icon size={20} />
              </span>
              <span>
                <strong>{title}</strong>
                <small>{text}</small>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
