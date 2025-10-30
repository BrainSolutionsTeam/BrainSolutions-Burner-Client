import { useMutation, useQuery } from "@tanstack/react-query";
import { useToast } from "../use-toast";
import apiFetch from "@/lib/apiFetch";

export interface UploadResponse {
  success: boolean;
  objectKey: string;
  url: string;
  message: string;
}

const UploadService = {
  useUploadProfilePicture() {
    const { toast } = useToast();
    return useMutation({
      mutationFn: async ({
        file,
        fileName,
        contentType,
      }: {
        file: File;
        fileName: string;
        contentType: string;
      }): Promise<UploadResponse> => {
        const arrayBuffer = await file.arrayBuffer();
        const base64String = Buffer.from(arrayBuffer).toString("base64");

        const res = await apiFetch("/api/upload/profile-picture", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileBuffer: base64String,
            fileName,
            contentType,
          }),
        });

        return res.json();
      },
      onSuccess: () => {
        toast({
          title: "Success",
          description: "Profile picture uploaded successfully.",
        });
      },
      onError: (error: any) => {
        toast({
          title: "Error uploading profile picture",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  },

  useProfilePictureUrl(objectKey: string) {
    return useQuery<string>({
      queryKey: ["profile-picture-url", objectKey],
      queryFn: async () => {
        const res = await apiFetch(`/api/upload/profile-picture/${objectKey}`);
        const data = await res.json();
        return data.url;
      },
      enabled: !!objectKey,
    });
  },
};

export default UploadService;
