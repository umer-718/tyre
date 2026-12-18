
import { requirePermission } from "@/lib/permissions";
import { requireWarehouseAccess } from "@/lib/warehouse-access";

export async function authorizeWarehouseLocation(warehouseId, action) {
  const access = await requirePermission("warehouses", action);

  if (access.response) {
    return { response: access.response };
  }

  const denied = await requireWarehouseAccess(access.user, warehouseId);

  if (denied) {
    return { response: denied };
  }

  return { user: access.user, response: null };
}
