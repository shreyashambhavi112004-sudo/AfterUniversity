import { Router } from "express";
import { createMarketplaceItem, getAllMarketplaceItems, getMarketplaceItemById, updateMarketplaceItem, deleteMarketplaceItem, searchMarketplaceItems, } from "../controllers/marketplaceController.js";
const router = Router();
router.get("/search", searchMarketplaceItems);
router.get("/", getAllMarketplaceItems);
router.get("/:id", getMarketplaceItemById);
router.post("/", createMarketplaceItem);
router.put("/:id", updateMarketplaceItem);
router.delete("/:id", deleteMarketplaceItem);
export default router;
//# sourceMappingURL=marketplaceRoutes.js.map