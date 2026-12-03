import { apiRequest } from "@/services/api";
import { useMemo } from "react";
import useSWR from "swr";

const fetcher = (path) => apiRequest(path).then((json) => json.data);

const OPTIONS = {
  revalidateOnFocus: false,
  dedupingInterval: 60000,
  shouldRetryOnError: true,
  errorRetryCount: 3,
};

const useResource = (path) => {
  const { data, error, isLoading, mutate } = useSWR(path, fetcher, OPTIONS);
  return { data, error, isLoading, retry: () => mutate() };
};

export const useProfile = () => useResource("/profile");
export const useProjects = () => useResource("/projects");
export const useCertificates = () => useResource("/certificates");
export const useSkills = () => useResource("/skills");
export const useExperience = () => useResource("/experience");
export const useEducation = () => useResource("/education");
export const useSiteSettings = () => useResource("/site");

const NO_HIDDEN_PAGES = [];

export const useHiddenPages = () => {
  const { data } = useSiteSettings();
  return useMemo(() => data?.navbar?.hiddenPages || NO_HIDDEN_PAGES, [data]);
};

export const useContactInfo = () => {
  const { data: profile, isLoading, error, retry } = useProfile();

  const info = {
    email: profile?.email || "",
    phone: profile?.phone || "",
    phoneRaw: profile?.phoneRaw || "",
    whatsapp: profile?.whatsapp || "",
    location: profile?.location || "",
    timezone: profile?.timezone || "",
    github: profile?.social?.github || "",
    linkedin: profile?.social?.linkedin || "",
    facebook: profile?.social?.facebook || "",
    instagram: profile?.social?.instagram || "",
    youtube: profile?.social?.youtube || "",
    socialOthers: profile?.social?.others || [],
    twitter: profile?.social?.twitterHandle || "",
    linkedInFollowers: profile?.social?.linkedInFollowers || "",
  };

  return { profile, info, hours: profile?.officeHours || {}, isLoading, error, retry };
};
