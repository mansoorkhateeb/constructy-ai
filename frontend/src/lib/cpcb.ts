import type { CPCBDetails, PrimaryCategory } from '@/lib/api'

export type CpcbPreset = {
  name: string
  occupierName: string
  occupierAddress: string
  authorizationNumberPrefix: string
  transporterName: string
  transporterContact: string
  transporterVehiclePrefix: string
  receiverFacilityName: string
  receiverFacilityAddress: string
}

export const karnatakaLocations = [
  'Mysuru',
  'Bengaluru',
  'Mangaluru',
  'Hubballi',
  'Belagavi',
  'Shivamogga',
]

export const cpcbPresets: CpcbPreset[] = [
  {
    name: 'Mysuru Site (Default)',
    occupierName: 'Reclaim Infra Pvt Ltd',
    occupierAddress: 'Hebbal Industrial Area, Mysuru, Karnataka',
    authorizationNumberPrefix: 'KSPCB/AUTH/CDW/MYS',
    transporterName: 'GreenHaul Logistics',
    transporterContact: '+91-9000001000',
    transporterVehiclePrefix: 'KA09GH',
    receiverFacilityName: 'Mysuru CDW Recovery Plant',
    receiverFacilityAddress: 'Nanjangud Road, Mysuru, Karnataka',
  },
  {
    name: 'Bengaluru Site',
    occupierName: 'Urban Circular Works',
    occupierAddress: 'Peenya Industrial Area, Bengaluru, Karnataka',
    authorizationNumberPrefix: 'KSPCB/AUTH/CDW/BLR',
    transporterName: 'MetroEco Transport',
    transporterContact: '+91-9000002000',
    transporterVehiclePrefix: 'KA01ME',
    receiverFacilityName: 'Bengaluru C&D Recycling Unit',
    receiverFacilityAddress: 'Kannur Main Road, Bengaluru, Karnataka',
  },
]

export const wasteCategoryByPrimary: Record<PrimaryCategory, string> = {
  Concrete: 'C&D Waste - Concrete',
  Metal: 'C&D Waste - Metal',
  'Bricks-Masonry': 'C&D Waste - Masonry',
  Wood: 'C&D Waste - Wood',
  Mixed: 'C&D Waste - Mixed',
  Other: 'C&D Waste - Other',
}

export function getTodayDateString() {
  return new Date().toISOString().slice(0, 10)
}

function serialSuffix() {
  return Math.floor(Math.random() * 900 + 100).toString()
}

export function buildCpcbDefaults(primaryCategory: PrimaryCategory, presetName?: string): CPCBDetails {
  const selectedPreset =
    cpcbPresets.find((preset) => preset.name === presetName) ?? cpcbPresets[0]
  const date = getTodayDateString()
  const compactDate = date.replaceAll('-', '')
  const suffix = serialSuffix()

  return {
    occupier_name: selectedPreset.occupierName,
    occupier_address: selectedPreset.occupierAddress,
    authorization_number: `${selectedPreset.authorizationNumberPrefix}-${compactDate}`,
    waste_category: wasteCategoryByPrimary[primaryCategory],
    manifest_number: `MN-${compactDate}-${suffix}`,
    dispatch_date: date,
    transporter_name: selectedPreset.transporterName,
    transporter_vehicle_number: `${selectedPreset.transporterVehiclePrefix}-${suffix}`,
    transporter_contact: selectedPreset.transporterContact,
    receiver_facility_name: selectedPreset.receiverFacilityName,
    receiver_facility_address: selectedPreset.receiverFacilityAddress,
  }
}
