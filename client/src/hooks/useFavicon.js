import { useSiteSettings } from "@/hooks/useContent";
import { useEffect } from "react";

const ICON_SELECTOR =
  'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]';

export const faviconUrl = (url) =>
  url && url.includes("/image/upload/") && !/\.pdf($|\?)/i.test(url)
    ? url.replace("/image/upload/", "/image/upload/f_png,w_192,h_192,c_fit/")
    : url;

export const useFavicon = () => {
  const { data } = useSiteSettings();
  const logo = data?.navbar?.logo?.secureUrl;

  useEffect(() => {
    let links = [...document.querySelectorAll(ICON_SELECTOR)];

    if (logo && links.length === 0) {
      const link = document.createElement("link");
      link.setAttribute("rel", "icon");
      document.head.appendChild(link);
      links = [link];
    }

    links.forEach((link) => {
      if (link.dataset.originalHref === undefined) {
        link.dataset.originalHref = link.getAttribute("href") || "";
        link.dataset.originalType = link.getAttribute("type") || "";
        link.dataset.originalSizes = link.getAttribute("sizes") || "";
      }

      if (logo) {
        link.setAttribute("href", faviconUrl(logo));
        link.setAttribute("type", "image/png");
        link.removeAttribute("sizes");
      } else {
        link.setAttribute("href", link.dataset.originalHref);
        const { originalType, originalSizes } = link.dataset;
        if (originalType) link.setAttribute("type", originalType);
        else link.removeAttribute("type");
        if (originalSizes) link.setAttribute("sizes", originalSizes);
      }
    });
  }, [logo]);
};
