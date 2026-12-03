import { Facebook, Github, Globe, Instagram, Linkedin, Twitter, Youtube } from "lucide-react";

export const buildSocialLinks = (info = {}) => {
  const handle = String(info.twitter || "").trim().replace(/^@/, "");
  const links = [
    { key: "github", label: "GitHub", href: info.github, Icon: Github },
    { key: "linkedin", label: "LinkedIn", href: info.linkedin, Icon: Linkedin },
    { key: "facebook", label: "Facebook", href: info.facebook, Icon: Facebook },
    { key: "instagram", label: "Instagram", href: info.instagram, Icon: Instagram },
    { key: "youtube", label: "YouTube", href: info.youtube, Icon: Youtube },
    { key: "twitter", label: "X (Twitter)", href: handle ? `https://x.com/${handle}` : "", Icon: Twitter },
  ];
  (info.socialOthers || []).forEach((item, i) => {
    links.push({ key: `other-${i}`, label: item.label, href: item.url, Icon: Globe });
  });
  return links.filter((l) => l.href);
};

export const githubUsername = (url) => {
  if (!url) return "";
  try {
    const u = new URL(url);
    if (!/^(www\.)?github\.com$/i.test(u.hostname)) return "";
    const name = u.pathname.split("/").filter(Boolean)[0] || "";
    return /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(name) ? name : "";
  } catch {
    return "";
  }
};
