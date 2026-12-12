import MarketplaceItem from "../models/MarketplaceItem.js";
import mongoose from "mongoose";
export const createMarketplaceItem = async (req, res) => {
    try {
        const { title, description, price, category, condition, images, location, seller, } = req.body;
        const updates = {
            title,
            description,
            price,
            category,
            condition,
            images,
            location,
        };
        // Check required fields
        if (typeof title !== "string" ||
            !title.trim() ||
            typeof description !== "string" ||
            !description.trim() ||
            price === undefined ||
            !category ||
            !condition ||
            typeof location !== "string" ||
            !location.trim() ||
            !seller) {
            res.status(400).json({
                message: "Please provide all required fields",
            });
            return;
        }
        // Check price
        const itemPrice = Number(price);
        if (!Number.isFinite(itemPrice) || itemPrice < 0) {
            res.status(400).json({
                success: false,
                message: "Price must be a valid non-negative number.",
            });
            return;
        }
        if (!mongoose.Types.ObjectId.isValid(seller)) {
            res.status(400).json({
                success: false,
                message: "Invalid seller id ",
            });
            return;
        }
        if (images !== undefined && (!Array.isArray(images) || !images.every((image) => typeof image === "string" && image.trim().length > 0))) {
            res.status(400).json({
                success: false,
                message: "Images must be an array of non-empty strings.",
            });
            return;
        }
        // Create marketplace item
        const item = await MarketplaceItem.create({
            title: title.trim(),
            description: description.trim(),
            price: itemPrice,
            category,
            condition,
            images: images ?? [],
            location: location.trim(),
            seller,
        });
        res.status(201).json({
            success: true,
            message: "Marketplace item created successfully",
            item,
        });
    }
    catch (error) {
        console.error("Create marketplace item error:", error);
        if (error instanceof mongoose.Error.ValidationError) {
            res.status(400).json({
                success: false,
                message: "Marketplace item validation failed",
                errors: Object.values(error.errors).map((validationError) => validationError.message),
            });
            return;
        }
        res.status(500).json({
            message: "Server error while creating marketplace item",
        });
    }
};
export const getAllMarketplaceItems = async (req, res) => {
    try {
        const items = await MarketplaceItem.find()
            .populate("seller", "name email")
            .sort({ createdAt: -1 });
        res.status(200).json({
            success: true,
            count: items.length,
            items: items,
        });
    }
    catch (error) {
        console.error("Get marketplace items error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching marketplace items",
        });
    }
};
export const getMarketplaceItemById = async (req, res) => {
    try {
        // got item by id
        const { id } = req.params;
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: "Invalid marketplace item ID",
            });
            return;
        }
        const item = await MarketplaceItem.findById(id).populate("seller", "name email");
        if (!item) {
            res.status(404).json({
                message: "Marketplace item not found",
            });
            return;
        }
        res.status(200).json({
            success: true,
            item: item,
        });
    }
    catch (error) {
        console.error("Get marketplace item error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching marketplace item",
        });
    }
};
export const updateMarketplaceItem = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.status(400).json({
                message: "invalid marketplace item id",
            });
            return;
        }
        const updates = req.body;
        const updatedItem = await MarketplaceItem.findByIdAndUpdate(id, updates, {
            new: true,
            runValidators: true,
        }).populate("seller", "name email");
        if (!updatedItem) {
            res.status(404).json({
                message: "Marketplace item not found",
            });
            return;
        }
        res.status(200).json({
            message: "Marketplace item updated successfully",
            item: updatedItem,
        });
    }
    catch (error) {
        console.error("update marketplace item error ", error);
        res.status(500).json({
            message: "Server error while updating marketplace"
        });
    }
};
export const deleteMarketplaceItem = async (req, res) => {
    try {
        // Get the ID from the URL
        const { id } = req.params;
        // Validate the ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.status(400).json({
                success: false,
                message: "Invalid marketplace item ID",
            });
            return;
        }
        // Find and delete the item
        const deletedItem = await MarketplaceItem.findByIdAndDelete(id);
        // Check whether the item exists
        if (!deletedItem) {
            res.status(404).json({
                success: false,
                message: "Marketplace item not found",
            });
            return;
        }
        // Send a success response
        res.status(200).json({
            success: true,
            message: "Marketplace item deleted successfully",
        });
    }
    catch (error) {
        console.error("Delete marketplace item error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while deleting marketplace item",
        });
    }
};
export const searchMarketplaceItems = async (req, res) => {
    try {
        const { q, location } = req.query;
        const filter = {};
        // Search by product title or description
        if (typeof q === "string" && q.trim()) {
            const searchRegex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
            filter.$or = [
                { title: searchRegex },
                { description: searchRegex },
            ];
        }
        // Filter by location
        if (typeof location === "string" && location.trim()) {
            const locationRegex = new RegExp(location.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
            filter.location = locationRegex;
        }
        // Fetch matching items (outside both if blocks)
        const items = await MarketplaceItem.find(filter)
            .populate("seller", "name email")
            .sort({ createdAt: -1 });
        res.status(200).json({
            success: true,
            count: items.length,
            items,
        });
    }
    catch (error) {
        console.error("Search marketplace item error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while searching marketplace items.",
        });
    }
};
//# sourceMappingURL=marketplaceController.js.map