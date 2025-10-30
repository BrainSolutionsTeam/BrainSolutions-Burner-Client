import apiFetch from "@/lib/apiFetch";
import { useQuery } from "@tanstack/react-query";

const CountriesService = {
  useCountries() {
    return useQuery({
      queryKey: ["countries"],
      queryFn: async () => {
        const res = await apiFetch("/api/countries");
        return res.json();
      },
    });
  },

  useActiveCountries() {
    return useQuery({
      queryKey: ["countries", "active"],
      queryFn: async () => {
        const res = await apiFetch("/api/countries/active");
        return res.json();
      },
    });
  },
};

export default CountriesService;
