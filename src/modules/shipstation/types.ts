export type Carrier = {
  carrier_id: string
  disabled_by_billing_plan: boolean
  friendly_name: string
  services: {
    service_code: string
    name: string
    domestic: boolean
    international: boolean
    delivery_days?: number | null
  }[]
  packages: {
    package_code: string
  }[]
  [k: string]: unknown
}

export type CarriersResponse = {
  carriers: Carrier[]
}

export type ShipStationAddress = {
  name: string
  phone: string
  email?: string | null
  company_name?: string | null
  address_line1: string
  address_line2?: string | null
  address_line3?: string | null
  city_locality: string
  state_province: string
  postal_code: string
  country_code: string
  address_residential_indicator: "unknown" | "yes" | "no"
  instructions?: string | null
  geolocation?: {
    type?: string
    value?: string
  }[]
}

export type Rate = {
  rate_id: string
  carrier_id: string
  carrier_friendly_name: string
  service_code: string
  service_type: string
  delivery_days: number | null
  estimated_delivery_date: string | null
  shipping_amount: {
    currency: string
    amount: number
  }
  insurance_amount: {
    currency: string
    amount: number
  }
  confirmation_amount: {
    currency: string
    amount: number
  }
  other_amount: {
    currency: string
    amount: number
  }
  tax_amount: {
    currency: string
    amount: number
  }
}

export type RateResponse = {
  rates: Rate[]
  errors?: {
    message: string
  }[]
}

export type GetShippingRatesRequest = {
  shipment_id?: string
  shipment?: Omit<Shipment, "shipment_id" | "shipment_status">
  rate_options: {
    carrier_ids: string[]
    service_codes: string[]
    preferred_currency: string
  }
}

export type GetShippingRatesResponse = {
  shipment_id: string
  carrier_id?: string
  service_code?: string
  external_order_id?: string
  rate_response: RateResponse
}

export type Shipment = {
  shipment_id: string
  carrier_id: string
  service_code: string
  ship_to: ShipStationAddress
  return_to?: ShipStationAddress
  is_return?: boolean
  ship_from: ShipStationAddress
  items?: {
    name?: string
    quantity?: number
    sku?: string
  }[]
  warehouse_id?: string
  shipment_status: "pending" | "processing" | "label_purchased" | "cancelled"
  [k: string]: unknown
}

export type Label = {
  label_id: string
  status: "processing" | "completed" | "error" | "voided"
  shipment_id: string
  ship_date: Date
  shipment_cost: {
    currency: string
    amount: number
  }
  insurance_cost: {
    currency: string
    amount: number
  }
  confirmation_amount: {
    currency: string
    amount: number
  }
  tracking_number: string
  tracking_url: string
  is_return_label: boolean
  carrier_id: string
  service_code: string
  trackable: string
  tracking_status: "unknown" | "in_transit" | "error" | "delivered"
  label_download: {
    href: string
    pdf: string
    png: string
    zpl: string
  }
}

export type VoidLabelResponse = {
  approved: boolean
  message: string
  reason_code?: string
}

export type WebhookEvent =
  | "track"
  | "batch"
  | "carrier_connected"
  | "rate"
  | "report_complete"
  | "sales_orders_imported"

export type Webhook = {
  webhook_id: string
  url: string
  event: WebhookEvent
  headers?: Record<string, string>
}

export type WebhookListResponse = {
  webhooks: Webhook[]
}

export type TrackingWebhookPayload = {
  resource_url: string
  resource_type: "API_TRACK"
  data: {
    tracking_number: string
    status_code: "UN" | "AC" | "IT" | "DE" | "EX" | "AT" | "NY"
    carrier_status_code?: string
    status_description?: string
    carrier_status_description?: string
    shipped_date?: string
    estimated_delivery_date?: string
    actual_delivery_date?: string
    exception_description?: string
    events?: {
      occurred_at: string
      carrier_occurred_at?: string
      description: string
      city_locality?: string
      state_province?: string
      country_code?: string
      postal_code?: string
      status_code?: string
      signer?: string
    }[]
  }
}
