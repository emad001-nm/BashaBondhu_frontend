/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GOOGLE_CLIENT_ID?: string
  readonly VITE_DEMO_ADMIN_EMAIL?: string
  readonly VITE_DEMO_ADMIN_PASSWORD?: string
  readonly VITE_DEMO_PROVIDER_EMAIL?: string
  readonly VITE_DEMO_PROVIDER_PASSWORD?: string
  readonly VITE_DEMO_SERVICE_MANAGER_EMAIL?: string
  readonly VITE_DEMO_SERVICE_MANAGER_PASSWORD?: string
  readonly VITE_DEMO_REGIONAL_OPERATOR_EMAIL?: string
  readonly VITE_DEMO_REGIONAL_OPERATOR_PASSWORD?: string
  readonly VITE_DEMO_SUPPORT_AGENT_EMAIL?: string
  readonly VITE_DEMO_SUPPORT_AGENT_PASSWORD?: string
  readonly VITE_DEMO_CUSTOMER_EMAIL?: string
  readonly VITE_DEMO_CUSTOMER_PASSWORD?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
