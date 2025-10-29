import { useMutation, useQuery } from "@tanstack/react-query";

export interface UploadResponse {
  success: boolean;
  objectKey: string;
  url: string;
  message: string;
}

const UploadService = {
  useUploadProfilePicture() {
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

        const res = await fetch("/api/upload/profile-picture", {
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
    });
  },

  useProfilePictureUrl(objectKey: string) {
    return useQuery<string>({
      queryKey: ["profile-picture-url", objectKey],
      queryFn: async () => {
        const res = await fetch(`/api/upload/profile-picture/${objectKey}`);
        const data = await res.json();
        return data.url;
      },
      enabled: !!objectKey,
    });
  },
};

export default UploadService;
