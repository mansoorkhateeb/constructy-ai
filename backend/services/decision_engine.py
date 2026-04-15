"""
Rule-based decision engine for CDW batches.
Updated for final realistic MVP - Caveat fixes applied

This engine uses material category, subcategory, and contamination levels
to recommend reuse, recycle, or dispose actions with economic values based
on Karnataka market data (as of 2024).
"""

from models.waste import PrimaryCategory, TagLevel, DecisionResult

# Karnataka recycled aggregate prices (per ton) - updated 2024
KARNATAKA_PRICES = {
    "Concrete": {
        "Plain": {"reuse_price": 1200, "recycle_price": 600},
        "Reinforced": {"reuse_price": 800, "recycle_price": 400},
        "Crushed": {"reuse_price": 500, "recycle_price": 300},
    },
    "Metal": {
        "Steel": {"reuse_price": 24000, "recycle_price": 18000},
        "Aluminium": {"reuse_price": 90000, "recycle_price": 70000},
        "Copper": {"reuse_price": 700000, "recycle_price": 550000},
    },
    "Bricks-Masonry": {
        "Clay Brick": {"reuse_price": 2500, "recycle_price": 800},
        "Fly-ash Brick": {"reuse_price": 2000, "recycle_price": 700},
        "Mortar Debris": {"reuse_price": 0, "recycle_price": 200},
    },
    "Wood": {
        "Softwood": {"reuse_price": 5000, "recycle_price": 2000},
        "Hardwood": {"reuse_price": 8000, "recycle_price": 3000},
        "Particleboard": {"reuse_price": 0, "recycle_price": 1000},
    },
    "Mixed": {
        "General Mix": {"reuse_price": 400, "recycle_price": 200},
        "Sorted Mix": {"reuse_price": 600, "recycle_price": 300},
    },
    "Other": {
        "Unknown": {"reuse_price": 0, "recycle_price": 100},
        "Hazardous": {"reuse_price": 0, "recycle_price": 0},
    },
}

# CO2 savings per ton (kg CO2e) - based on virgin material substitution
CO2_FACTORS = {
    "Concrete": {"reuse": 0.4, "recycle": 0.2, "dispose": 0},
    "Metal": {"reuse": 2.1, "recycle": 1.4, "dispose": 0},
    "Bricks-Masonry": {"reuse": 0.3, "recycle": 0.15, "dispose": 0},
    "Wood": {"reuse": 1.5, "recycle": 0.8, "dispose": 0},
    "Mixed": {"reuse": 0.2, "recycle": 0.1, "dispose": 0},
    "Other": {"reuse": 0, "recycle": 0, "dispose": 0},
}


def _get_base_action(
    primary_category: str,
    subcategory: str,
    metal_presence: TagLevel,
    contamination: TagLevel,
) -> tuple[str, str]:
    """
    Determine base action (Reuse/Recycle/Dispose) based on material properties.
    Returns: (action, reasoning)
    """

    # HIGH contamination → dispose
    if contamination == TagLevel.HIGH:
        return (
            "Dispose",
            f"{subcategory} with high contamination cannot be safely recovered.",
        )

    # Wood handling
    if primary_category == "Wood":
        if subcategory == "Particleboard" or contamination == TagLevel.MEDIUM:
            return ("Recycle", f"{subcategory} suitable for mulch/biomass recovery.")
        return ("Reuse", f"{subcategory} in good condition can be reused directly.")

    # Concrete handling
    if primary_category == "Concrete":
        if subcategory == "Plain" and contamination == TagLevel.LOW:
            return ("Reuse", f"{subcategory} concrete ideal for aggregate production.")
        if subcategory in ["Reinforced", "Crushed"]:
            return ("Recycle", f"{subcategory} concrete can be downcycled into road base.")
        return ("Recycle", f"{subcategory} concrete recoverable through crushing.")

    # Bricks-Masonry handling
    if primary_category == "Bricks-Masonry":
        if subcategory == "Clay Brick" and contamination == TagLevel.LOW:
            return ("Reuse", f"{subcategory} suitable for reuse in new construction.")
        if subcategory == "Mortar Debris":
            return ("Dispose", "Mortar debris has low recovery value.")
        return ("Recycle", f"{subcategory} can be crushed for fill material.")

    # Metal handling
    if primary_category == "Metal":
        if contamination == TagLevel.LOW:
            return ("Reuse", f"{subcategory} scrap can be directly routed for high-value reuse/recovery.")
        if contamination == TagLevel.MEDIUM:
            return ("Recycle", f"{subcategory} requires cleaning and recycling.")
        return ("Dispose", f"{subcategory} with high contamination requires controlled disposal.")

    # Mixed handling
    if primary_category == "Mixed":
        if contamination == TagLevel.LOW:
            return ("Recycle", "Sorted mix can be separated and recovered.")
        return ("Dispose", "High-contamination mixed waste has limited recovery options.")

    # Default: Other category
    return ("Dispose", "Waste stream requires manual assessment.")


def get_decision(
    primary_category: PrimaryCategory,
    subcategory: str,
    metal_presence: TagLevel,
    contamination: TagLevel,
    quantity_tons: float,
) -> DecisionResult:
    """
    Generate a decision result based on material properties and quantity.
    Uses rule-based logic with Karnataka market prices.
    """

    primary_str = primary_category.value
    action, reasoning = _get_base_action(primary_str, subcategory, metal_presence, contamination)

    # Get price from lookup table
    price_data = KARNATAKA_PRICES.get(primary_str, {}).get(subcategory, {})
    if action == "Reuse":
        unit_price = price_data.get("reuse_price", 0)
    else:  # Recycle or Dispose
        unit_price = price_data.get("recycle_price", 0)

    economic_value = unit_price * quantity_tons

    # CO2 savings calculation
    co2_factor = CO2_FACTORS.get(primary_str, {})
    if action == "Reuse":
        co2_kg = co2_factor.get("reuse", 0) * quantity_tons * 1000  # Convert to kg
    elif action == "Recycle":
        co2_kg = co2_factor.get("recycle", 0) * quantity_tons * 1000
    else:
        co2_kg = 0

    return DecisionResult(
        action=action,
        reasoning=reasoning,
        economic_value_inr=round(economic_value, 2),
        co2_savings_kg=round(co2_kg, 2),
    )
