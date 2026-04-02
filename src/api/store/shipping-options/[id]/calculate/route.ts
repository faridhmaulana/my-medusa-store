import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { calculateShippingOptionsPricesWorkflow } from "@medusajs/core-flows"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { ShipStationClient } from "../../../../../modules/shipstation/client"

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { cart_id, data: bodyData } = req.validatedBody as {
    cart_id: string
    data?: Record<string, unknown>
  }

  // 1. Hitung harga via workflow bawaan Medusa
  const { result } = await calculateShippingOptionsPricesWorkflow(req.scope).run({
    input: {
      shipping_options: [{ id: req.params.id, data: bodyData }],
      cart_id,
    },
  })

  // 2. Fetch shipping option dari DB
  const { data: soData } = await query.graph({
    entity: "shipping_option",
    fields: ["id", "name", "price_type", "amount", "data", "service_zone.fulfillment_set_id"],
    filters: { id: req.params.id },
  })
  const shippingOption = soData[0] as any
  const priceData = result[0]

  shippingOption.calculated_price = priceData
  shippingOption.amount = priceData.calculated_amount
  shippingOption.is_tax_inclusive = priceData.is_calculated_price_tax_inclusive

  // 3. Enrichment: tambah delivery info dari ShipStation
  try {
    const optionData = shippingOption.data as Record<string, unknown>
    const { carrier_id, carrier_service_code } = optionData as {
      carrier_id?: string
      carrier_service_code?: string
    }

    if (carrier_id && carrier_service_code) {
      const { data: cartData } = await query.graph({
        entity: "cart",
        fields: ["currency_code", "shipping_address.*", "items.*", "items.variant.weight"],
        filters: { id: cart_id },
      })
      const cart = cartData[0] as any

      if (cart?.shipping_address?.address_1) {
        // Ambil from_location via fulfillment_set → location_fulfillment_set → stock_location
        const fulfillmentSetId = shippingOption.service_zone?.fulfillment_set_id
        let fromLocation: any = null

        if (fulfillmentSetId) {
          const { data: lfsList } = await query.graph({
            entity: "location_fulfillment_set",
            fields: ["stock_location_id"],
            filters: { fulfillment_set_id: fulfillmentSetId },
          })
          if (lfsList[0]?.stock_location_id) {
            const { data: locData } = await query.graph({
              entity: "stock_location",
              fields: ["name", "address.*"],
              filters: { id: lfsList[0].stock_location_id },
            })
            fromLocation = locData[0]
          }
        }

        if (fromLocation?.address?.address_1) {
          const client = new ShipStationClient({
            api_key: process.env.SHIPSTATION_API_KEY!,
          })

          const ship_to = {
            name: `${cart.shipping_address.first_name || ""} ${cart.shipping_address.last_name || ""}`.trim(),
            phone: cart.shipping_address.phone || "",
            address_line1: cart.shipping_address.address_1 || "",
            city_locality: cart.shipping_address.city || "",
            state_province: cart.shipping_address.province || "",
            postal_code: cart.shipping_address.postal_code || "",
            country_code: cart.shipping_address.country_code || "",
            address_residential_indicator: "unknown" as const,
          }

          const ship_from = {
            name: fromLocation.name || "",
            phone: fromLocation.address.phone || "",
            address_line1: fromLocation.address.address_1 || "",
            city_locality: fromLocation.address.city || "",
            state_province: fromLocation.address.province || "",
            postal_code: fromLocation.address.postal_code || "",
            country_code: fromLocation.address.country_code || "",
            address_residential_indicator: "unknown" as const,
          }

          const packageWeight = (cart.items || []).reduce((sum: number, item: any) => {
            const w = item.variant?.weight || 0
            return sum + w * (item.quantity || 1)
          }, 0)
          const weightInKg = packageWeight > 0 ? packageWeight / 1000 : 0.1

          const ratesResp = await client.getShippingRates({
            shipment: {
              carrier_id,
              service_code: carrier_service_code,
              ship_to,
              ship_from,
              packages: [{ weight: { value: weightInKg, unit: "kilogram" } }],
            } as any,
            rate_options: {
              carrier_ids: [carrier_id],
              service_codes: [carrier_service_code],
              preferred_currency: cart.currency_code || "usd",
            },
          })

          const rate = ratesResp.rate_response?.rates?.[0]
          if (rate) {
            shippingOption.data = {
              ...shippingOption.data,
              delivery_days: rate.delivery_days ?? null,
              estimated_delivery_date: rate.estimated_delivery_date ?? null,
              carrier_friendly_name:
                rate.carrier_friendly_name ?? optionData.carrier_friendly_name ?? null,
            }
          }
        }
      }
    }
  } catch {
    // Jika ShipStation gagal, tetap return response normal tanpa delivery info
  }

  res.status(200).json({ shipping_option: shippingOption })
}
