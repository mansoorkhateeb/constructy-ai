"""
Material Fingerprint Generation Service.
"""
from models.waste import (
    WasteInput, MaterialFingerprint, ContaminationLevel, 
    PotentialLevel, Condition, WasteType
)

# Purity baseline scores
MATERIAL_PURITY_BASE = {
    WasteType.STEEL: 0.85,
    WasteType.CONCRETE: 0.70,
    WasteType.WOOD: 0.65,
    WasteType.BRICK: 0.60,
}

CONDITION_MODIFIER = {
    Condition.GOOD: 0.15,
    Condition.MIXED: 0.0,
    Condition.POOR: -0.20,
}


def _calculate_purity(waste_type: WasteType, condition: Condition) -> float:
    """Calculate material purity based on type and condition."""
    base_purity = MATERIAL_PURITY_BASE.get(waste_type, 0.5)
    modifier = CONDITION_MODIFIER.get(condition, 0.0)
    return max(0.0, min(1.0, base_purity + modifier))


def _assess_contamination(purity: float, condition: Condition) -> ContaminationLevel:
    """Assess contamination level."""
    if condition == Condition.POOR:
        return ContaminationLevel.HIGH if purity < 0.5 else ContaminationLevel.MEDIUM
    if purity >= 0.75:
        return ContaminationLevel.LOW
    elif purity >= 0.50:
        return ContaminationLevel.MEDIUM
    return ContaminationLevel.HIGH


def _assess_reuse_potential(
    waste_type: WasteType, purity: float, contamination: ContaminationLevel
) -> PotentialLevel:
    """Assess reuse potential."""
    if contamination == ContaminationLevel.HIGH:
        return PotentialLevel.LOW
    
    if waste_type == WasteType.STEEL:
        return PotentialLevel.HIGH if purity >= 0.7 else PotentialLevel.MEDIUM
    
    if waste_type == WasteType.CONCRETE:
        if purity >= 0.75 and contamination == ContaminationLevel.LOW:
            return PotentialLevel.HIGH
        return PotentialLevel.MEDIUM if purity >= 0.55 else PotentialLevel.LOW
    
    if waste_type == WasteType.WOOD:
        if purity >= 0.75:
            return PotentialLevel.HIGH
        return PotentialLevel.MEDIUM if purity >= 0.50 else PotentialLevel.LOW
    
    if waste_type == WasteType.BRICK:
        return PotentialLevel.MEDIUM if purity >= 0.70 else PotentialLevel.LOW
    
    return PotentialLevel.LOW


def generate_fingerprint(waste_input: WasteInput) -> MaterialFingerprint:
    """Generate a material fingerprint from waste input."""
    purity = _calculate_purity(waste_input.type, waste_input.condition)
    contamination = _assess_contamination(purity, waste_input.condition)
    reuse_potential = _assess_reuse_potential(waste_input.type, purity, contamination)
    
    return MaterialFingerprint(
        material=waste_input.type.value,
        purity=round(purity, 2),
        contamination=contamination,
        reuse_potential=reuse_potential
    )
