import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Save, Trash2, Loader2, Camera } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { PersonParticipations } from "@/components/PersonParticipations";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { geocodeAddress, buildAddress } from "@/utils/geocoding";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  getNationalities,
  getCountries,
  getRegionForCountry,
} from "@/utils/countryData";
import PeopleService from "@/hooks/services/usePeople";

const PersonDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { isSuperAdmin, isRegionAdmin } = useUserRole();
  const navigate = useNavigate();
  const { toast } = useToast();
  const isNew = id === "new";
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State for dropdowns, form, etc.
  const [regions, setRegions] = useState<any[]>([]);
  const [countries, setCountries] = useState<any[]>([]);
  const [genders, setGenders] = useState<string[]>([]);
  const [pronouns, setPronouns] = useState<string[]>([]);
  const [nationalities, setNationalities] = useState<string[]>([]);
  const [countriesList, setCountriesList] = useState<string[]>([]);
  const [autoRegion, setAutoRegion] = useState<string>("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [originalAddress, setOriginalAddress] = useState({
    address: "",
    city: "",
    country: "",
  });
  const [uploadingPicture, setUploadingPicture] = useState(false);
  const [isOwnProfile, setIsOwnProfile] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    display_name: "",
    burner_name: "",
    email: "",
    phone: "",
    nationality: "",
    country: "",
    city: "",
    address: "",
    birthday: "",
    gender: "",
    gender_pronouns: "",
    preferred_language: "en",
    instagram: "",
    facebook_url: "",
    discord_name: "",
    website: "",
    visibility_level: "members" as "public" | "members" | "private",
    consent_email_contact: false,
    consent_map_visibility: false,
    newsletter_belgian_burners: false,
    region_id: "",
    picture_url: "",
  });

  // PeopleService hooks
  const { data: personData, isLoading: personLoading } =
    PeopleService.usePersonById(!isNew && id ? id : "");
  const createPerson = PeopleService.useCreatePerson();
  const updatePerson = PeopleService.useUpdatePerson();
  const deletePerson = PeopleService.useDeletePerson();

  // Loading states
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const canEdit = isNew || isOwnProfile || isSuperAdmin || isRegionAdmin;
  const canDelete = isSuperAdmin;

  // Load dropdown options (regions, countries, genders, pronouns, etc.)
  useEffect(() => {
    const loadDropdownOptions = async () => {
      // For now, load from static utils, but you can migrate these to a service if needed
      setNationalities(getNationalities());
      setCountriesList(getCountries());

      // Optionally load from API if needed, but here we use static
      setRegions([]); // Optionally load from API if needed
      setCountries([]); // Optionally load from API if needed
      // Genders and pronouns (can be static or loaded from API)
      setGenders(["Female", "Male", "Other"]);
      setPronouns(["she/her", "he/him", "they/them"]);
    };
    loadDropdownOptions();
    // eslint-disable-next-line
  }, []);

  // Load person data for edit
  useEffect(() => {
    if (!isNew && personData) {
      setIsOwnProfile(personData.owner_user_id === user?.id);
      setOriginalAddress({
        address: personData.address || "",
        city: personData.city || "",
        country: personData.country || "",
      });
      if (personData.country)
        setAutoRegion(getRegionForCountry(personData.country));
      setFormData({
        first_name: personData.first_name || "",
        last_name: personData.last_name || "",
        display_name: personData.display_name || "",
        burner_name: personData.burner_name || "",
        email: personData.email || "",
        phone: personData.phone || "",
        nationality: personData.nationality || "",
        country: personData.country || "",
        city: personData.city || "",
        address: personData.address || "",
        birthday: personData.birthday || "",
        gender: personData.gender || "",
        gender_pronouns: personData.gender_pronouns || "",
        preferred_language: personData.preferred_language || "en",
        instagram: personData.instagram || "",
        facebook_url: personData.facebook_url || "",
        discord_name: personData.discord_name || "",
        website: personData.website || "",
        visibility_level: personData.visibility_level || "members",
        consent_email_contact: personData.consent_email_contact || false,
        consent_map_visibility: personData.consent_map_visibility || false,
        newsletter_belgian_burners:
          personData.newsletter_belgian_burners || false,
        region_id: personData.region_id || "",
        picture_url: personData.picture_url || "",
      });
    }
    // eslint-disable-next-line
  }, [personData, isNew, user]);

  // Validation and save handler
  const handleSave = async () => {
    const errors: Record<string, string> = {};
    if (!formData.display_name && !formData.first_name) {
      errors.display_name = "At least Display Name or First Name is required";
      errors.first_name = "At least Display Name or First Name is required";
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      toast({
        title: "Validation Error",
        description: Object.values(errors)[0],
        variant: "destructive",
      });
      return;
    }
    setFieldErrors({});
    setSaving(true);
    try {
      // Check if address has changed and geocode if needed
      const addressChanged =
        formData.address !== originalAddress.address ||
        formData.city !== originalAddress.city ||
        formData.country !== originalAddress.country;
      let lat = null;
      let lng = null;
      if (
        (isNew || addressChanged) &&
        (formData.address || formData.city || formData.country)
      ) {
        const fullAddress = buildAddress(
          formData.address,
          formData.city,
          formData.country
        );
        const geoResult = await geocodeAddress(fullAddress);
        if (geoResult) {
          lat = geoResult.lat;
          lng = geoResult.lng;
          toast({
            title: "Address geocoded",
            description: "Location coordinates updated successfully",
          });
        }
      }
      const personPayload: any = {
        ...formData,
        owner_user_id: user?.id,
      };
      if (lat !== null && lng !== null) {
        personPayload.lat = lat;
        personPayload.lng = lng;
      }
      if (isNew) {
        // Check if user already has a profile
        // This should be done via API. We'll assume API returns error if duplicate.
        const res = await createPerson.mutateAsync(personPayload);
        if (
          res &&
          res.error &&
          res.error.code === "PROFILE_EXISTS" &&
          res.existingId
        ) {
          toast({
            title: "Profile exists",
            description: "You already have a profile. Redirecting to edit it.",
          });
          navigate(`/people/${res.existingId}`);
          return;
        }
        toast({ title: "Profile created successfully" });
      } else {
        await updatePerson.mutateAsync({ id: id!, data: personPayload });
        toast({ title: "Profile updated successfully" });
        setOriginalAddress({
          address: formData.address,
          city: formData.city,
          country: formData.country,
        });
      }
      navigate("/people");
    } catch (error: any) {
      toast({
        title: "Error saving profile",
        description: error?.message || "An error occurred",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field: keyof typeof formData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (field === "country") {
      const region = getRegionForCountry(value);
      setAutoRegion(region);
    }
  };

  // Delete handler
  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deletePerson.mutateAsync(id!);
      toast({ title: "Profile deleted successfully" });
      navigate("/people");
    } catch (error: any) {
      toast({
        title: "Error deleting profile",
        description: error?.message || "An error occurred",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  // Picture upload handler
  const handlePictureUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Please upload an image file",
        variant: "destructive",
      });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload an image smaller than 5MB",
        variant: "destructive",
      });
      return;
    }
    setUploadingPicture(true);
    try {
      // Call API endpoint for upload (assumed to exist at /api/people/upload-picture)
      const form = new FormData();
      form.append("file", file);
      form.append("userId", user?.id || "");
      const res = await fetch("/api/people/upload-picture", {
        method: "POST",
        body: form,
      });
      const result = await res.json();
      if (!res.ok || !result.url) {
        throw new Error(result.error || "Upload failed");
      }
      setFormData((prev) => ({ ...prev, picture_url: result.url }));
      toast({ title: "Profile picture uploaded successfully" });
    } catch (error: any) {
      toast({
        title: "Error uploading picture",
        description: error?.message || "An error occurred",
        variant: "destructive",
      });
    } finally {
      setUploadingPicture(false);
    }
  };

  if (!canEdit && !personLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card>
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              You can only edit your own profile
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (personLoading) {
    // isNew never loads, but personLoading is for edit
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen"
      style={{ background: "var(--gradient-subtle)" }}
    >
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Button variant="ghost" size="sm" onClick={() => navigate("/people")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to People
          </Button>
          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Save
            </Button>
            {!isNew && canDelete && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" disabled={deleting}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Profile?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently delete
                      this profile.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete}>
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto p-6 max-w-4xl">
        <Card>
          <CardHeader className="relative">
            <div className="flex justify-between items-start">
              <div>
                <CardTitle>
                  {isNew ? "Create Your Profile" : "Edit Profile"}
                </CardTitle>
                <CardDescription>
                  {isNew
                    ? "Set up your Burner community profile"
                    : "Update your profile information"}
                </CardDescription>
              </div>
              <div className="flex flex-col items-center gap-2">
                <Avatar
                  className="h-24 w-24 cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <AvatarImage
                    src={formData.picture_url}
                    alt={formData.display_name || "Profile"}
                  />
                  <AvatarFallback className="text-2xl">
                    {formData.display_name?.charAt(0) ||
                      formData.first_name?.charAt(0) ||
                      "?"}
                  </AvatarFallback>
                </Avatar>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPicture}
                >
                  {uploadingPicture ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Camera className="h-4 w-4 mr-2" />
                  )}
                  {uploadingPicture ? "Uploading..." : "Change"}
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePictureUpload}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Basic Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="first_name">First Name</Label>
                  <Input
                    id="first_name"
                    value={formData.first_name}
                    onChange={(e) =>
                      setFormData({ ...formData, first_name: e.target.value })
                    }
                    className={
                      fieldErrors.first_name ? "border-destructive" : ""
                    }
                  />
                  {fieldErrors.first_name && (
                    <p className="text-sm text-destructive">
                      {fieldErrors.first_name}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="last_name">Last Name</Label>
                  <Input
                    id="last_name"
                    value={formData.last_name}
                    onChange={(e) =>
                      setFormData({ ...formData, last_name: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="display_name">Display Name *</Label>
                  <Input
                    id="display_name"
                    value={formData.display_name}
                    onChange={(e) =>
                      setFormData({ ...formData, display_name: e.target.value })
                    }
                    placeholder="How you want to be known"
                    className={
                      fieldErrors.display_name ? "border-destructive" : ""
                    }
                  />
                  {fieldErrors.display_name && (
                    <p className="text-sm text-destructive">
                      {fieldErrors.display_name}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="burner_name">Playa Name</Label>
                  <Input
                    id="burner_name"
                    value={formData.burner_name}
                    onChange={(e) =>
                      setFormData({ ...formData, burner_name: e.target.value })
                    }
                    placeholder="Your Burner alias"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="birthday">Birthday</Label>
                  <Input
                    id="birthday"
                    type="date"
                    value={formData.birthday}
                    onChange={(e) => handleChange("birthday", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="nationality">Nationality</Label>
                  <Select
                    value={formData.nationality || "not_specified"}
                    onValueChange={(v) =>
                      handleChange(
                        "nationality",
                        v === "not_specified" ? "" : v
                      )
                    }
                  >
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Select nationality" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover z-50 max-h-[300px]">
                      <SelectItem value="not_specified">
                        Not specified
                      </SelectItem>
                      {nationalities.map((nat) => (
                        <SelectItem key={nat} value={nat}>
                          {nat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="preferred_language">Preferred Language</Label>
                  <Select
                    value={formData.preferred_language}
                    onValueChange={(v) => handleChange("preferred_language", v)}
                  >
                    <SelectTrigger className="bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-popover z-50">
                      <SelectItem value="nl">Nederlands</SelectItem>
                      <SelectItem value="fr">Français</SelectItem>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="de">German</SelectItem>
                      <SelectItem value="es">Spanish</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Select
                    value={formData.gender || "not_specified"}
                    onValueChange={(v) =>
                      handleChange("gender", v === "not_specified" ? "" : v)
                    }
                  >
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover z-50">
                      <SelectItem value="not_specified">
                        Prefer not to say
                      </SelectItem>
                      {genders.map((gender) => (
                        <SelectItem key={gender} value={gender}>
                          {gender}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="gender_pronouns">Pronouns</Label>
                  <Select
                    value={formData.gender_pronouns || "not_specified"}
                    onValueChange={(v) =>
                      handleChange(
                        "gender_pronouns",
                        v === "not_specified" ? "" : v
                      )
                    }
                  >
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Select pronouns" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover z-50">
                      <SelectItem value="not_specified">
                        Prefer not to say
                      </SelectItem>
                      {pronouns.map((pronoun) => (
                        <SelectItem key={pronoun} value={pronoun}>
                          {pronoun}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {!isNew && (
              <PersonParticipations personId={id!} canEdit={canEdit} />
            )}

            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Location</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="address">Street + Number</Label>
                  <Input
                    id="address"
                    placeholder="e.g., Rue de la Loi 16"
                    value={formData.address}
                    onChange={(e) => handleChange("address", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="postal_code">Postal Code</Label>
                  <Input
                    id="postal_code"
                    placeholder="e.g., 1000"
                    value={
                      formData.city?.includes(",")
                        ? formData.city.split(",")[0].trim()
                        : ""
                    }
                    onChange={(e) => {
                      const postalCode = e.target.value;
                      const cityName = formData.city?.includes(",")
                        ? formData.city.split(",").slice(1).join(",").trim()
                        : formData.city;
                      handleChange(
                        "city",
                        cityName ? `${postalCode}, ${cityName}` : postalCode
                      );
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="city_name">City</Label>
                  <Input
                    id="city_name"
                    placeholder="e.g., Brussels"
                    value={
                      formData.city?.includes(",")
                        ? formData.city.split(",").slice(1).join(",").trim()
                        : formData.city || ""
                    }
                    onChange={(e) => {
                      const cityName = e.target.value;
                      const postalCode = formData.city?.includes(",")
                        ? formData.city.split(",")[0].trim()
                        : "";
                      handleChange(
                        "city",
                        postalCode ? `${postalCode}, ${cityName}` : cityName
                      );
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="country">Country</Label>
                  <Select
                    value={formData.country || "not_specified"}
                    onValueChange={(v) =>
                      handleChange("country", v === "not_specified" ? "" : v)
                    }
                  >
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Select country" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover z-50 max-h-[300px]">
                      <SelectItem value="not_specified">
                        Not specified
                      </SelectItem>
                      {countriesList.map((country) => (
                        <SelectItem key={country} value={country}>
                          {country}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="auto_region">Region (Auto-detected)</Label>
                  <Input
                    id="auto_region"
                    value={autoRegion || "Select a country to detect region"}
                    readOnly
                    disabled
                    className="bg-muted"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Social Links</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="instagram">Instagram</Label>
                  <Input
                    id="instagram"
                    value={formData.instagram}
                    onChange={(e) =>
                      setFormData({ ...formData, instagram: e.target.value })
                    }
                    placeholder="@username"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="discord_name">Discord Name</Label>
                  <Input
                    id="discord_name"
                    value={formData.discord_name}
                    onChange={(e) =>
                      setFormData({ ...formData, discord_name: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="facebook_url">Facebook URL</Label>
                  <Input
                    id="facebook_url"
                    type="url"
                    value={formData.facebook_url}
                    onChange={(e) =>
                      setFormData({ ...formData, facebook_url: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="website">Website</Label>
                  <Input
                    id="website"
                    type="url"
                    value={formData.website}
                    onChange={(e) =>
                      setFormData({ ...formData, website: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="consent_email"
                      checked={formData.consent_email_contact}
                      onCheckedChange={(checked) =>
                        setFormData({
                          ...formData,
                          consent_email_contact: checked,
                        })
                      }
                    />
                    <Label htmlFor="consent_email">
                      I consent to receive email communications
                    </Label>
                  </div>
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label>Newsletter Belgian Burners</Label>
                  <RadioGroup
                    value={formData.newsletter_belgian_burners ? "yes" : "no"}
                    onValueChange={(v) =>
                      setFormData({
                        ...formData,
                        newsletter_belgian_burners: v === "yes",
                      })
                    }
                    className="flex items-center space-x-4"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="yes" id="newsletter-yes" />
                      <Label
                        htmlFor="newsletter-yes"
                        className="font-normal cursor-pointer"
                      >
                        Yes
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="no" id="newsletter-no" />
                      <Label
                        htmlFor="newsletter-no"
                        className="font-normal cursor-pointer"
                      >
                        No
                      </Label>
                    </div>
                  </RadioGroup>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Privacy & Preferences</h3>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="visibility_level">Profile Visibility</Label>
                  <Select
                    value={formData.visibility_level}
                    onValueChange={(v: any) =>
                      setFormData({ ...formData, visibility_level: v })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="public">
                        Public - Anyone can see
                      </SelectItem>
                      <SelectItem value="members">
                        Members - Only logged in users
                      </SelectItem>
                      <SelectItem value="private">
                        Private - Only admins
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="consent_map"
                    checked={formData.consent_map_visibility}
                    onCheckedChange={(checked) =>
                      setFormData({
                        ...formData,
                        consent_map_visibility: checked,
                      })
                    }
                  />
                  <Label htmlFor="consent_map">
                    Show my location on community maps
                  </Label>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default PersonDetail;
