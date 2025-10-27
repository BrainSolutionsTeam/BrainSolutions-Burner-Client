// Geocoding utilities using OpenStreetMap Nominatim API

export interface GeocodingResult {
  lat: number;
  lng: number;
  display_name: string;
}

/**
 * Geocode an address using OpenStreetMap Nominatim API
 * @param address Full address string to geocode
 * @returns Promise with lat/lng coordinates or null if not found
 */
export async function geocodeAddress(address: string): Promise<GeocodingResult | null> {
  if (!address || address.trim() === '') {
    return null;
  }

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`,
      {
        headers: {
          'User-Agent': 'BurnerCommunityApp/1.0'
        }
      }
    );

    if (!response.ok) {
      throw new Error('Geocoding request failed');
    }

    const data = await response.json();
    
    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon),
        display_name: data[0].display_name
      };
    }

    return null;
  } catch (error) {
    console.error('Geocoding error:', error);
    return null;
  }
}

/**
 * Build address string from components
 */
export function buildAddress(
  address?: string | null,
  city?: string | null,
  country?: string | null
): string {
  const parts = [address, city, country].filter(part => part && part.trim() !== '');
  return parts.join(', ');
}
