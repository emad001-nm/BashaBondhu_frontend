import { useMemo } from 'react'
import { MapPin, UsersRound } from 'lucide-react'
import type { ServiceCoverageStatus } from '../../api'
import type { CoverageDivision } from './homepageData'
import type { HomepageCopy } from './homepageI18n'

const BANGLADESH_DIVISIONS = [
  { code: 'DHK', match: 'dhaka', labelEn: 'Dhaka', labelBn: 'ঢাকা' },
  { code: 'CTG', match: 'chattogram', labelEn: 'Chattogram', labelBn: 'চট্টগ্রাম' },
  { code: 'SYL', match: 'sylhet', labelEn: 'Sylhet', labelBn: 'সিলেট' },
  { code: 'RAJ', match: 'rajshahi', labelEn: 'Rajshahi', labelBn: 'রাজশাহী' },
  { code: 'KHL', match: 'khulna', labelEn: 'Khulna', labelBn: 'খুলনা' },
  { code: 'BAR', match: 'barishal', labelEn: 'Barishal', labelBn: 'বরিশাল' },
  { code: 'RGP', match: 'rangpur', labelEn: 'Rangpur', labelBn: 'রংপুর' },
  { code: 'MYM', match: 'mymensingh', labelEn: 'Mymensingh', labelBn: 'ময়মনসিংহ' },
]

function matchDivision(match: string, code: string, divisions: CoverageDivision[]): CoverageDivision | undefined {
  return divisions.find((d) => {
    const n = d.name.toLowerCase()
    const c = d.code.toLowerCase()
    if (match === 'chattogram') return n.includes('chattogram') || n.includes('chittagong') || c === 'ctg'
    if (match === 'barishal') return n.includes('barishal') || n.includes('barisal') || c === 'bar'
    return n.includes(match) || c === code.toLowerCase()
  })
}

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
}: {
  divisions: CoverageDivision[]
  selectedId: string
  onSelectDivision: (division: CoverageDivision | null, fallbackName?: string) => void
  onCheckServices: (divisionId: string) => void
  copy: HomepageCopy['coverage']
  lang: 'en' | 'bn'
}) {
  const rows = useMemo(
    () =>
      BANGLADESH_DIVISIONS.map((meta) => ({
        meta,
        record: matchDivision(meta.match, meta.code, divisions),
      })),
    [divisions],
  )

  const statusText = (status?: ServiceCoverageStatus) => {
    if (status === 'ACTIVE') return copy.activeStatus
    if (status === 'COMING_SOON') return copy.soonStatus
    return copy.plannedStatus
  }

  return (
    <div className="cov-wrap">
      <div className="cov-legend" aria-label="Coverage status legend">
        <span><i className="is-active" />{copy.legendActive}</span>
        <span><i className="is-soon" />{copy.legendSoon}</span>
        <span><i className="is-planned" />{copy.legendPlanned}</span>
      </div>

      <div className="cov-grid" role="list">
        {rows.map(({ meta, record }) => {
          const isSelected = Boolean(record && selectedId === record.id)
          const st = statusClass(record?.status)
          const title = lang === 'bn' ? meta.labelBn : record?.name || meta.labelEn
          return (
            <button
              key={meta.code}
              type="button"
              role="listitem"
              className={`cov-tile ${st}${isSelected ? ' is-selected' : ''}`}
              onClick={() => {
                onSelectDivision(record || null, meta.labelEn)
                if (record) onCheckServices(record.id)
              }}
            >
              <div className="cov-tile-top">
                <span className="cov-name">{title}</span>
                <span className={`cov-pill ${st}`}>{statusText(record?.status)}</span>
              </div>
              {record ? (
                <div className="cov-tile-meta">
                  <span><MapPin size={13} />{copy.districtsCovered(record.activeDistricts, record.totalDistricts)}</span>
                  <span><UsersRound size={13} />{copy.providersCount(record.availableProviders)}</span>
                </div>
              ) : (
                <div className="cov-tile-meta">
                  <span>{copy.plannedStatus}</span>
                </div>
              )}
              {record && (
                <span className="cov-tile-go">
                  {copy.checkAreaBtn}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
