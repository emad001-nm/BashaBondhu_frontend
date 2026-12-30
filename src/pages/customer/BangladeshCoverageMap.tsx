import { useMemo } from 'react'
import { Building2, MapPin, UsersRound } from 'lucide-react'
import type { ServiceCoverageStatus } from '../../api'
import type { CoverageDivision } from './homepageData'
import type { HomepageCopy } from './homepageI18n'

// Coordinates are visual anchors only. Division records and labels always come from the API.
const DIVISION_PIN_POSITIONS = [
  { x: 76, y: 54 }, { x: 118, y: 92 }, { x: 170, y: 98 }, { x: 66, y: 116 },
  { x: 116, y: 138 }, { x: 76, y: 186 }, { x: 116, y: 204 }, { x: 170, y: 184 },
]

function statusClass(status: ServiceCoverageStatus | undefined) {
  if (status === 'ACTIVE') return 'is-active'
  if (status === 'COMING_SOON') return 'is-soon'
  return 'is-planned'
}

export default function BangladeshCoverageMap({
  divisions,
  selectedId,
  onSelectDivision,
  onCheckServices,
  copy,
  lang,
  fallbackProviderCount = 0,
}: {
  divisions: CoverageDivision[]
  selectedId: string
  onSelectDivision: (division: CoverageDivision | null, fallbackName?: string) => void
  onCheckServices: (divisionId: string, status: ServiceCoverageStatus) => void
  copy: HomepageCopy['coverage']
  lang: 'en' | 'bn'
  fallbackProviderCount?: number
}) {
  const rows = useMemo(
    () => divisions.map((record, index) => ({ record, position: DIVISION_PIN_POSITIONS[index] })),
    [divisions],
  )

  const activeDivisionsCount = divisions.filter((d) => d.status === 'ACTIVE').length
  const totalProviders = divisions.reduce((sum, d) => sum + (d.availableProviders || 0), 0) || fallbackProviderCount
  const totalDistricts = divisions.reduce((sum, d) => sum + (d.activeDistricts || 0), 0)
  const mappedDistricts = divisions.reduce((sum, d) => sum + (d.totalDistricts || 0), 0)

  const statusText = (status?: ServiceCoverageStatus) => {
    if (status === 'ACTIVE') return copy.activeStatus
    if (status === 'COMING_SOON') return copy.soonStatus
    return copy.plannedStatus
  }

  return (
    <div className="cov-trust-wrap">
      <div className="cov-trust-main">
        {/* Stylized Bangladesh Map with clickable division pins */}
        <div className="cov-map-box" aria-label={copy.title}>
          <svg viewBox="0 0 230 270" className="cov-bd-svg" role="img" aria-label="Bangladesh service coverage map">
            <path
              className="cov-bd-outline"
              d="M62 24 L88 22 L104 42 L95 60 L124 66 L146 82 L182 78 L194 98 L178 122 L162 128 L168 152 L192 164 L204 202 L190 242 L176 232 L170 198 L152 178 L142 204 L126 226 L112 222 L98 232 L76 228 L66 202 L54 176 L58 144 L44 126 L42 102 L56 84 L50 56 Z"
            />
            {rows.map(({ record, position }) => {
              if (!position) return null
              const st = statusClass(record?.status)
              const isSelected = Boolean(record && selectedId === record.id)
              const title = record.name
              return (
                <g
                  key={record.id}
                  className={`cov-pin ${st}${isSelected ? ' is-selected' : ''}`}
                  transform={`translate(${position.x}, ${position.y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${title}: ${statusText(record?.status)}`}
                  onClick={() => {
                    onSelectDivision(record, record.name)
                    onCheckServices(record.id, record.status)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onSelectDivision(record, record.name)
                      onCheckServices(record.id, record.status)
                    }
                  }}
                >
                  <circle r={isSelected ? 13 : 10} className="cov-pin-halo" />
                  <circle r={isSelected ? 6.5 : 5.2} className="cov-pin-dot" />
                  <title>{`${title} — ${statusText(record?.status)}`}</title>
                </g>
              )
            })}
          </svg>
        </div>

        {/* 3 Real Live Stats matching reference layout */}
        <div className="cov-stats-row">
          <div className="cov-stat-item">
            <span className="cov-stat-icon"><Building2 size={24} strokeWidth={1.8} /></span>
            <strong>{activeDivisionsCount > 0 ? activeDivisionsCount : divisions.length}</strong>
            <span>{lang === 'bn' ? 'সক্রিয় বিভাগ' : 'Active Divisions'}</span>
          </div>

          <div className="cov-stat-item">
            <span className="cov-stat-icon"><UsersRound size={24} strokeWidth={1.8} /></span>
            <strong>{totalProviders}</strong>
            <span>{lang === 'bn' ? 'যাচাইকৃত প্রোভাইডার' : 'Verified Providers'}</span>
          </div>

          <div className="cov-stat-item">
            <span className="cov-stat-icon"><MapPin size={24} strokeWidth={1.8} /></span>
          <strong>{totalDistricts > 0 ? totalDistricts : mappedDistricts}</strong>
            <span>{totalDistricts > 0
              ? (lang === 'bn' ? 'সক্রিয় জেলা' : 'Active Districts')
              : (lang === 'bn' ? 'ম্যাপ করা জেলা' : 'Districts Mapped')}</span>
          </div>
        </div>
      </div>

      {/* Compact interactive division quick-check bar */}
      <div className="cov-chip-bar" role="list" aria-label={copy.legendActive}>
        {rows.map(({ record }) => {
          const isSelected = Boolean(record && selectedId === record.id)
          const st = statusClass(record?.status)
          const title = record.name
          return (
            <button
              key={record.id}
              type="button"
              role="listitem"
              className={`cov-chip ${st}${isSelected ? ' is-selected' : ''}`}
              onClick={() => {
                onSelectDivision(record, record.name)
                onCheckServices(record.id, record.status)
              }}
            >
              <i className={st} />
              <span>{title}</span>
              <small>{statusText(record?.status)}</small>
            </button>
          )
        })}
      </div>
    </div>
  )
}
