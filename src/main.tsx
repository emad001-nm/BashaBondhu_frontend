import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { prefetchGet } from './api'
import { App } from './App'
import './styles.css'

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
  if (locationId) {
    prefetchGet('/providers/featured', { limit: 6, locationId }, 60_000)
  }
} else if (routePath === '/services') {
  const divisionId = routeParams.get('divisionId') || localStorage.getItem('bb_division_id') || ''
  const districtId = routeParams.has('districtId') ? routeParams.get('districtId') || '' : localStorage.getItem('bb_district_id') || ''
  const upazilaId = routeParams.get('upazilaId') || ''
  const unionWardId = routeParams.get('unionWardId') || ''
  const areaId = routeParams.get('areaId') || ''
  const locationId = areaId || unionWardId || upazilaId || districtId || divisionId
  prefetchGet('/services/catalog', {
    ...(routeParams.get('q')?.trim() ? { q: routeParams.get('q')!.trim() } : {}),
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
} else if (routePath.startsWith('/services/')) {
  const serviceId = routePath.slice('/services/'.length).split('/')[0]
  if (serviceId && serviceId !== 'catalog') {
    const locationId = routeParams.get('locationId') || localStorage.getItem('bb_division_id') || ''
    prefetchGet(`/services/${serviceId}/details`, locationId ? { locationId } : undefined, 2 * 60_000)
    if (locationId) {
      prefetchGet(`/locations/${locationId}/path`, undefined, 10 * 60_000)
    }
    prefetchGet('/public/homepage-meta', undefined, 2 * 60_000)
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter><App /></BrowserRouter>
  </React.StrictMode>,
)
