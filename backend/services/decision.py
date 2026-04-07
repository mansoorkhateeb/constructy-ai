"""
Decision Engine Service.
"""
from models.waste import MaterialFingerprint, Recommendation, ContaminationLevel, PotentialLevel

MATERIAL_BASE_VALUE = {"Steel": 25000, "Concrete": 800, "Wood": 3000, "Brick": 500}
CO2_SAVINGS_BASE = {"Steel": 70, "Concrete": 25, "Wood": 40, "Brick": 20}


def get_recommendation(fingerprint: MaterialFingerprint) -> Recommendation:
    """Generate handling recommendation based on material fingerprint."""
    material = fingerprint.material
    purity = fingerprint.purity
    contamination = fingerprint.contamination
    reuse_potential = fingerprint.reuse_potential
    
    # High contamination requires disposal
    if contamination == ContaminationLevel.HIGH:
        return Recommendation(
            action="Dispose safely",
            reason=f"High contamination level detected. Material requires proper disposal."
        )
    
    # Steel is always recyclable
    if material == "Steel":
        if purity >= 0.8:
            return Recommendation(
                action="Recycle (Premium)",
                reason=f"High-purity steel ({purity:.0%}) is highly valuable for premium recycling."
            )
        return Recommendation(
            action="Recycle",
            reason=f"Steel is infinitely recyclable. Current purity ({purity:.0%}) allows standard recycling."
        )
    
    # Concrete with high purity -> reuse as aggregate
    if material == "Concrete":
        if purity >= 0.75 and contamination == ContaminationLevel.LOW:
            return Recommendation(
                action="Reuse as aggregate",
                reason=f"High purity concrete ({purity:.0%}) with low contamination is ideal for aggregate reuse."
            )
        elif purity >= 0.55:
            return Recommendation(
                action="Recycle (Downcycle)",
                reason=f"Medium purity ({purity:.0%}) concrete can be downcycled into road base material."
            )
        return Recommendation(action="Dispose", reason=f"Low purity concrete ({purity:.0%}) not suitable for recycling.")
    
    # Wood handling
    if material == "Wood":
        if reuse_potential == PotentialLevel.HIGH:
            return Recommendation(
                action="Reuse directly",
                reason=f"Good condition wood with high purity ({purity:.0%}) can be reused directly."
            )
        elif reuse_potential == PotentialLevel.MEDIUM:
            return Recommendation(
                action="Recycle (Chipboard/Mulch)",
                reason=f"Medium quality wood ({purity:.0%}) can be processed into chipboard or mulch."
            )
        return Recommendation(action="Energy recovery", reason="Low quality wood suited for biomass energy recovery.")
    
    # Brick handling
    if material == "Brick":
        if reuse_potential in [PotentialLevel.HIGH, PotentialLevel.MEDIUM]:
            return Recommendation(
                action="Crush and reuse",
                reason=f"Brick with purity {purity:.0%} can be crushed for landscaping or drainage."
            )
        return Recommendation(action="Dispose (Fill material)", reason="Low quality brick can be used as fill material.")
    
    return Recommendation(action="Assess manually", reason="Material requires manual assessment.")


def calculate_estimated_value(fingerprint: MaterialFingerprint, quantity: float) -> float:
    """Calculate estimated recovery value."""
    base_value = MATERIAL_BASE_VALUE.get(fingerprint.material, 500)
    purity_multiplier = 0.5 + (fingerprint.purity * 0.5)
    
    penalty = {ContaminationLevel.LOW: 1.0, ContaminationLevel.MEDIUM: 0.7, ContaminationLevel.HIGH: 0.3}
    contamination_penalty = penalty.get(fingerprint.contamination, 0.5)
    
    return round(base_value * quantity * purity_multiplier * contamination_penalty, 2)


def calculate_co2_savings(fingerprint: MaterialFingerprint, quantity: float) -> str:
    """Calculate estimated CO2 savings."""
    base_savings = CO2_SAVINGS_BASE.get(fingerprint.material, 15)
    
    multiplier = {PotentialLevel.HIGH: 1.2, PotentialLevel.MEDIUM: 1.0, PotentialLevel.LOW: 0.6}
    potential_mult = multiplier.get(fingerprint.reuse_potential, 1.0)
    
    if fingerprint.contamination == ContaminationLevel.HIGH:
        potential_mult *= 0.5
    
    final_savings = min(95, base_savings * potential_mult)
    return f"{final_savings:.0f}%"
