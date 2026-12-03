import { useContactInfo, useHiddenPages, useSiteSettings } from "@/hooks/useContent";
import { optimizeImage } from "@/utils/format";
import { buildSocialLinks } from "@/utils/social";
import { Code2, Mail, Phone } from "lucide-react";
import { Link } from "react-router-dom";

const pageLinks = [
  { name: "Home", path: "/" },
  { name: "About", path: "/about" },
  { name: "Education", path: "/education" },
  { name: "Experience", path: "/experience" },
  { name: "Skills", path: "/skills" },
  { name: "Projects", path: "/projects" },
  { name: "Certificates", path: "/certificates" },
  { name: "Contact", path: "/contact" },
];

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const { profile, info: CONTACT_INFO } = useContactInfo();
  const { data: site } = useSiteSettings();
  const hiddenPages = useHiddenPages();
  const visibleLinks = pageLinks.filter((link) => !hiddenPages.includes(link.path));
  const column1 = visibleLinks.slice(0, 3);
  const column2 = visibleLinks.slice(3, 6);
  const column3 = visibleLinks.slice(6);
  const logoUrl = site?.navbar?.logo?.secureUrl;
  const socialLinks = buildSocialLinks(CONTACT_INFO);
  const fullName = profile?.name || "";
  const firstName = fullName.split(" ")[0];

  return (
    <footer className="relative mt-24">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 py-12">
          <div className="space-y-4">
            <Link to="/" className="flex items-center space-x-3">
              {logoUrl ? (
                <img
                  src={optimizeImage(logoUrl, 96)}
                  alt=""
                  className="w-8 h-8 object-contain"
                />
              ) : (
                <Code2 className="w-8 h-8 text-white" aria-hidden="true" />
              )}
              <span className="text-xl font-bold text-white">
                {fullName}
              </span>
            </Link>
            <p className="text-sm text-gray-400">
              {profile?.footerBlurb}
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-white">Contact</h3>
            <ul className="space-y-3">
              <li>
                <a
                  href={`mailto:${CONTACT_INFO.email}`}
                  className="text-sm text-gray-400 hover:text-white transition-colors flex items-center gap-2"
                  aria-label={`Email ${fullName}`}
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  {CONTACT_INFO.email}
                </a>
              </li>
              <li>
                <a
                  href={`tel:${CONTACT_INFO.phoneRaw}`}
                  className="text-sm text-gray-400 hover:text-white transition-colors flex items-center gap-2"
                  aria-label={`Call ${fullName}`}
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  {CONTACT_INFO.phone}
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-white">Quick Links</h3>
            <div className="grid grid-cols-3 gap-x-6 gap-y-3">
              <div>
                {column1.map((link) => (
                  <Link
                    key={link.path}
                    to={link.path}
                    className="block text-sm text-gray-400 hover:text-white transition-colors mb-2"
                  >
                    {link.name}
                  </Link>
                ))}
              </div>
              <div>
                {column2.map((link) => (
                  <Link
                    key={link.path}
                    to={link.path}
                    className="block text-sm text-gray-400 hover:text-white transition-colors mb-2"
                  >
                    {link.name}
                  </Link>
                ))}
              </div>
              <div>
                {column3.map((link) => (
                  <Link
                    key={link.path}
                    to={link.path}
                    className="block text-sm text-gray-400 hover:text-white transition-colors mb-2"
                  >
                    {link.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-white">Social</h3>
            <div className="flex space-x-4">
              {socialLinks.map(({ key, label, href, Icon }) => (
                <a
                  key={key}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-400 hover:text-white transition-colors"
                  aria-label={`${label} profile`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </a>
              ))}
              <a
                href={`mailto:${CONTACT_INFO.email}`}
                className="text-gray-400 hover:text-white transition-colors"
                aria-label="Email"
              >
                <Mail className="w-5 h-5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm text-gray-400">
              © {currentYear} {fullName}. All rights reserved.
            </p>
            <div className="flex items-center space-x-6 mt-4 md:mt-0">
              <Link
                to="/admin/login"
                className="text-sm text-gray-400 hover:text-white transition-colors"
              >
                Admin Login
              </Link>
              <span className="text-sm text-gray-400 flex items-center gap-2">
                <svg
                  className="w-3 h-3"
                  fill="currentColor"
                  viewBox="0 0 32 32"
                  aria-hidden="true"
                >
                  <path d="M12 1L24 22H0L12 1Z" />
                </svg>
                {firstName}'s Portfolio
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
