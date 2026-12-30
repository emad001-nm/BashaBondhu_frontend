import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { prefetchGet } from './api'
import { App } from './App'
import './styles.css'
import './support.css'
import './reports.css'
import './audit.css'
import './system-settings.css'
import './access.css'

// Warm public data before React mounts. On a cold visit this lets API latency
// overlap with app startup and the lazy customer page chunk download.
const routePath = window.location.pathname
const routeParams = new URLSearchParams(window.location.search)
prefetchGet('/categories', undefined, 5 * 60_000)
prefetchGet('/locations', { level: 'DIVISION' }, 10 * 60_000)
// Home and service search both need the district list to build their location
// filters. Warm it alongside divisions before the lazy customer page mounts.
if (window.location.pathname === '/' || window.location.pathname === '/services') {
  prefetchGet('/locations', { level: 'DISTRICT' }, 10 * 60_000)
}

if (routePath === '/') {
  prefetchGet('/services/catalog', { size: 8, sort: 'POPULARITY' }, 60_000)
  prefetchGet('/public/homepage-meta', undefined, 2 * 60_000)
  const locationId = localStorage.getItem('bb_district_id') || localStorage.getItem('bb_division_id') || ''
  prefetchGet('/providers/featured', { limit: 6, ...(locationId ? { locationId } : {}) }, 60_000)
} else if (routePath === '/services') {
  const divisionId = routeParams.get('divisionId') || localStorage.getItem('bb_division_id') || ''
  const districtId = routeParams.get('districtId') || ''
  const locationId = districtId || divisionId
  prefetchGet('/services/catalog', {
    ...(routeParams.get('q') ? { q: routeParams.get('q')! } : {}),
    ...(routeParams.get('category') ? { category: routeParams.get('category')! } : {}),
    ...(routeParams.get('subcategory') ? { subcategory: routeParams.get('subcategory')! } : {}),
    ...(locationId ? { locationId } : {}),
    availableOnly: routeParams.get('availableOnly') === 'true',
    ...(routeParams.get('minPrice') ? { minPrice: Number(routeParams.get('minPrice')) } : {}),
    ...(routeParams.get('maxPrice') ? { maxPrice: Number(routeParams.get('maxPrice')) } : {}),
    ...(routeParams.get('minRating') ? { minRating: Number(routeParams.get('minRating')) } : {}),
    sort: routeParams.get('sort') || 'POPULARITY',
    page: 0,
    size: 12,
  }, 60_000)
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter><App /></BrowserRouter>
  </React.StrictMode>,
)
