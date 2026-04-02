import {
  defineMiddlewares,
  validateAndTransformBody,
  authenticate,
} from "@medusajs/framework/http"
import { z } from "zod"
import { PostAdminCustomerPointsSchema, PostAdminVariantPointConfigSchema } from "./admin/validators"
import { PostStoreRedeemPointsSchema, DeleteStoreRedeemPointsSchema } from "./store/validators"

const PostStoreCalculateShippingOptionSchema = z.object({
  cart_id: z.string(),
  data: z.record(z.unknown()).optional(),
})

export default defineMiddlewares({
  routes: [
    {
      matcher: "/store/shipping-options/:id/calculate",
      method: "POST",
      middlewares: [
        validateAndTransformBody(PostStoreCalculateShippingOptionSchema),
      ],
    },
    {
      matcher: "/admin/customers/:id/points",
      method: "POST",
      middlewares: [
        validateAndTransformBody(PostAdminCustomerPointsSchema),
      ],
    },
    {
      matcher: "/admin/variants/:id/point-config",
      method: "POST",
      middlewares: [
        validateAndTransformBody(PostAdminVariantPointConfigSchema),
      ],
    },
    {
      matcher: "/store/customers/me/points",
      middlewares: [
        authenticate("customer", ["session", "bearer"]),
      ],
    },
    {
      matcher: "/store/customers/me/points/redeem",
      method: "POST",
      middlewares: [
        authenticate("customer", ["session", "bearer"]),
        validateAndTransformBody(PostStoreRedeemPointsSchema),
      ],
    },
    {
      matcher: "/store/customers/me/points/redeem",
      method: "DELETE",
      middlewares: [
        authenticate("customer", ["session", "bearer"]),
        validateAndTransformBody(DeleteStoreRedeemPointsSchema),
      ],
    },
  ],
})
