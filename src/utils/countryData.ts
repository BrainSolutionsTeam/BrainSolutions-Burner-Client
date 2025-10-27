import nationalitiesCSV from '@/data/nationalities.csv?raw';
import countryRegionsCSV from '@/data/country-regions.csv?raw';

export interface CountryRegion {
  country: string;
  region: string;
  code: string;
}

export const getNationalities = (): string[] => {
  const lines = nationalitiesCSV.split('\n').slice(1); // Skip header
  return lines
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .sort();
};

export const getCountryRegions = (): CountryRegion[] => {
  const lines = countryRegionsCSV.split('\n').slice(1); // Skip header
  return lines
    .map(line => {
      const parts = line.split(';');
      if (parts.length >= 4) {
        return {
          region: parts[1]?.trim() || '',
          country: parts[2]?.trim() || '',
          code: parts[3]?.trim() || ''
        };
      }
      return null;
    })
    .filter((item): item is CountryRegion => item !== null && item.country.length > 0);
};

export const getRegionForCountry = (country: string): string => {
  const countryRegions = getCountryRegions();
  const match = countryRegions.find(cr => 
    cr.country.toLowerCase() === country.toLowerCase()
  );
  return match?.region || '';
};

export const getCountries = (): string[] => {
  return getCountryRegions()
    .map(cr => cr.country)
    .filter((country, index, self) => self.indexOf(country) === index)
    .sort();
};
