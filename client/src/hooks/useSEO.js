import { useSiteSettings } from "@/hooks/useContent";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const FALLBACK_BASE_URL = import.meta.env.VITE_SITE_URL || "https://niladri1.vercel.app";

const PAGE_META = {
  "/": {
    title: "Niladri Chatterjee - Full Stack Developer | MERN Stack Expert",
    description:
      "Niladri Chatterjee — Full Stack Developer specializing in MERN stack, React.js, Node.js, Next.js and TypeScript. Based in Kolkata, India.",
  },
  "/about": {
    title: "About - Niladri Chatterjee | Full Stack Developer",
    description:
      "Learn about Niladri Chatterjee — B.Tech Computer Science graduate, Full Stack Developer with 3+ internships and 10+ projects.",
  },
  "/projects": {
    title: "Projects - Niladri Chatterjee | Full Stack Developer Portfolio",
    description:
      "Explore full-stack web projects built by Niladri Chatterjee using React.js, Node.js, MongoDB, Next.js and TypeScript.",
  },
  "/skills": {
    title: "Skills - Niladri Chatterjee | React, Node.js, MERN Stack",
    description:
      "Technical skills of Niladri Chatterjee — React.js, Node.js, Express, MongoDB, Next.js, TypeScript, AWS, Docker and more.",
  },
  "/experience": {
    title: "Experience - Niladri Chatterjee | Full Stack Developer",
    description:
      "Professional experience of Niladri Chatterjee including internships in full stack web development.",
  },
  "/education": {
    title: "Education - Niladri Chatterjee | B.Tech Computer Science",
    description:
      "Educational background of Niladri Chatterjee — B.Tech in Computer Science with 8.48 CGPA.",
  },
  "/certificates": {
    title: "Certificates - Niladri Chatterjee | Developer Certifications",
    description:
      "Professional certifications and achievements of Niladri Chatterjee in web development and cloud technologies.",
  },
  "/contact": {
    title: "Contact - Niladri Chatterjee | Hire a Full Stack Developer",
    description:
      "Get in touch with Niladri Chatterjee for freelance projects, job opportunities or collaborations.",
  },
};

const FALLBACK_META = {
  title: "Niladri Chatterjee - Full Stack Developer",
  description:
    "Portfolio of Niladri Chatterjee — Full Stack Developer specializing in MERN stack.",
};

const DEFAULT_ROBOTS =
  "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

const setAttr = (selector, attr, value) => {
  if (value === undefined || value === null || value === "") return;
  document.querySelector(selector)?.setAttribute(attr, value);
};

export const useSEO = () => {
  const location = useLocation();
  const { data: seo } = useSiteSettings();

  useEffect(() => {
    const base = (seo?.baseUrl || FALLBACK_BASE_URL).replace(/\/$/, "");
    const dbPage = seo?.pages?.find((p) => p.path === location.pathname);
    const fallback = PAGE_META[location.pathname] ?? FALLBACK_META;

    const title = dbPage?.title || fallback.title;
    const description = dbPage?.description || fallback.description;
    const ogTitle = dbPage?.ogTitle || title;
    const ogDescription = dbPage?.ogDescription || description;
    const url = dbPage?.canonicalUrl || `${base}${location.pathname}`;
    const image = dbPage?.ogImage?.secureUrl || seo?.defaultOgImage?.secureUrl;

    document.title = title;
    setAttr('meta[name="description"]', "content", description);
    setAttr('meta[property="og:title"]', "content", ogTitle);
    setAttr('meta[property="og:description"]', "content", ogDescription);
    setAttr('meta[property="og:url"]', "content", url);
    setAttr('meta[property="og:image"]', "content", image);
    setAttr('meta[name="twitter:title"]', "content", ogTitle);
    setAttr('meta[name="twitter:description"]', "content", ogDescription);
    setAttr('meta[name="twitter:url"]', "content", url);
    setAttr('meta[name="twitter:image"]', "content", image);
    setAttr('meta[name="robots"]', "content", dbPage?.noindex ? "noindex, nofollow" : DEFAULT_ROBOTS);
    setAttr('link[rel="canonical"]', "href", url);
  }, [location.pathname, seo]);
};
