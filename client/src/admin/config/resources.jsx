import { MediaThumb } from "@/admin/components/MediaLibrary";
import { Badge } from "@/admin/components/ui";
import { ACHIEVEMENT_OPTIONS } from "@/components/icons";
import { formatDMY } from "@/utils/format";
import {
  Award,
  Briefcase,
  FolderKanban,
  GraduationCap,
  Home,
  PanelTop,
  Phone,
  Settings,
  User,
} from "lucide-react";

const STATUS_OPTIONS = [
  { value: "published", label: "Published" },
  { value: "draft", label: "Draft" },
];

const statusField = { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS, default: "published" };
const orderField = { name: "order", label: "Display order", type: "number", min: 0, max: 100000, default: 0, help: "Lower numbers appear first" };

const dateRange = (start, end, current) =>
  `${formatDMY(start)} – ${current ? "Present" : end ? formatDMY(end) : "—"}`;

const thumb = (media) =>
  media ? (
    <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
      <MediaThumb media={media} />
    </div>
  ) : (
    <div className="w-12 h-12 rounded-lg bg-white/5 flex-shrink-0" />
  );

const titleCell = (media, primary, secondary) => (
  <div className="flex items-center gap-3 min-w-[200px]">
    {thumb(media)}
    <div className="min-w-0">
      <p className="font-medium text-white truncate max-w-[280px]">{primary}</p>
      {secondary && <p className="text-xs text-gray-500 truncate max-w-[280px]">{secondary}</p>}
    </div>
  </div>
);

const statusCell = (item) => (
  <Badge tone={item.status === "published" ? "green" : "yellow"}>{item.status}</Badge>
);

export const RESOURCES = {
  projects: {
    key: "projects",
    title: "Projects",
    singular: "Project",
    endpoint: "/projects",
    icon: FolderKanban,
    columns: [
      { label: "Project", render: (p) => titleCell(p.thumbnail, p.title, `/${p.slug}`) },
      { label: "Technologies", render: (p) => <span className="text-gray-400">{p.technologies?.length || 0}</span> },
      { label: "Featured", render: (p) => (p.featured ? <Badge tone="blue">Featured</Badge> : "—") },
      { label: "Order", render: (p) => p.order },
      { label: "Status", render: statusCell },
    ],
    fields: [
      { name: "title", label: "Project title", type: "text", required: true, maxLength: 150, placeholder: "e.g. Personal Portfolio Website" },
      { name: "slug", label: "Slug", type: "text", help: "Leave blank to generate from the title", maxLength: 100, placeholder: "auto-generated-from-title" },
      { name: "shortDescription", label: "Short description", type: "textarea", rows: 3, required: true, maxLength: 600, placeholder: "One or two sentences shown on the project card" },
      { name: "fullDescription", label: "Full description", type: "textarea", rows: 8, maxLength: 10000, placeholder: "Detailed description: what it does, how you built it, what you learned" },
      { name: "thumbnail", label: "Thumbnail", type: "media", mediaKind: "image", purpose: "projects" },
      { name: "images", label: "Project images", type: "mediaMulti", mediaKind: "image", purpose: "projects" },
      { name: "technologies", label: "Technologies", type: "tags", placeholder: "Type a technology and press Enter, e.g. React" },
      { name: "githubUrl", label: "GitHub URL", type: "url", placeholder: "https://github.com/your-username/project" },
      { name: "liveUrl", label: "Live demo URL", type: "url", placeholder: "https://your-project.vercel.app" },
      { name: "featured", label: "Featured", type: "checkbox", checkboxLabel: "Show as featured" },
      orderField,
      statusField,
    ],
  },

  certificates: {
    key: "certificates",
    title: "Certificates",
    singular: "Certificate",
    endpoint: "/certificates",
    icon: Award,
    columns: [
      { label: "Certificate", render: (c) => titleCell(c.file, c.title, c.issuer) },
      { label: "Issued", render: (c) => formatDMY(c.issueDate) },
      { label: "Order", render: (c) => c.order },
      { label: "Status", render: statusCell },
    ],
    fields: [
      { name: "title", label: "Certificate name", type: "text", required: true, maxLength: 200, placeholder: "e.g. React Developer Certification" },
      { name: "issuer", label: "Issuing organisation", type: "text", required: true, maxLength: 150, placeholder: "e.g. Meta, Google, Coursera" },
      { name: "issueDate", label: "Issue date", type: "date", required: true, placeholder: "dd/mm/yyyy" },
      { name: "expirationDate", label: "Expiration date", type: "date", placeholder: "dd/mm/yyyy", help: "Leave empty if it does not expire" },
      { name: "credentialId", label: "Credential ID", type: "text", maxLength: 150, placeholder: "e.g. ABC-123456" },
      { name: "credentialUrl", label: "Verification URL", type: "url", placeholder: "https://verify.example.com/your-certificate" },
      { name: "file", label: "Certificate image or PDF", type: "media", mediaKind: "any", purpose: "certificates" },
      { name: "description", label: "Description", type: "textarea", rows: 3, maxLength: 1000, placeholder: "What did you learn or achieve with this certificate?" },
      { name: "skills", label: "Skills", type: "tags", placeholder: "Type a skill and press Enter, e.g. React" },
      orderField,
      statusField,
    ],
  },

  experience: {
    key: "experience",
    title: "Experience",
    singular: "Experience",
    endpoint: "/experience",
    icon: Briefcase,
    columns: [
      { label: "Role", render: (e) => titleCell(e.logo || e.image, e.title, e.company) },
      { label: "Period", render: (e) => dateRange(e.startDate, e.endDate, e.current) },
      { label: "Type", render: (e) => e.employmentType },
      { label: "Order", render: (e) => e.order },
      { label: "Status", render: statusCell },
    ],
    fields: [
      { name: "company", label: "Company", type: "text", required: true, maxLength: 150, placeholder: "e.g. Acme Technologies" },
      { name: "title", label: "Job title", type: "text", required: true, maxLength: 150, placeholder: "e.g. Full Stack Developer Intern" },
      {
        name: "employmentType",
        label: "Employment type",
        type: "select",
        required: true,
        default: "Internship",
        options: ["Internship", "Full-time", "Part-time", "Contract", "Freelance", "Other"],
      },
      { name: "location", label: "Location", type: "text", maxLength: 150, placeholder: "e.g. Kolkata, India" },
      { name: "startDate", label: "Start date", type: "date", required: true, placeholder: "dd/mm/yyyy" },
      { name: "endDate", label: "End date", type: "date", placeholder: "dd/mm/yyyy", help: "Leave empty if ongoing" },
      { name: "current", label: "Current job", type: "checkbox", checkboxLabel: "I currently work here" },
      { name: "description", label: "Summary", type: "textarea", rows: 3, maxLength: 2000, placeholder: "A short summary of your role", help: "Shown on the site only when no responsibilities are listed" },
      { name: "responsibilities", label: "Responsibilities", type: "list", multiline: true, placeholder: "e.g. Built REST APIs with Node.js and Express" },
      { name: "technologies", label: "Technologies", type: "tags", placeholder: "Type a technology and press Enter, e.g. React" },
      { name: "logo", label: "Company logo", type: "media", mediaKind: "image", purpose: "experience" },
      { name: "image", label: "Card image", type: "media", mediaKind: "image", purpose: "experience" },
      { name: "certificate", label: "Experience certificate (PDF)", type: "media", mediaKind: "document", purpose: "experience" },
      orderField,
      statusField,
    ],
  },

  education: {
    key: "education",
    title: "Education",
    singular: "Education",
    endpoint: "/education",
    icon: GraduationCap,
    columns: [
      { label: "Institution", render: (e) => titleCell(e.image, e.institution, e.degree) },
      { label: "Period", render: (e) => dateRange(e.startDate, e.endDate, e.current) },
      { label: "Grade", render: (e) => e.grade || "—" },
      { label: "Order", render: (e) => e.order },
      { label: "Status", render: statusCell },
    ],
    fields: [
      { name: "institution", label: "Institution", type: "text", required: true, maxLength: 200, placeholder: "e.g. Jadavpur University" },
      { name: "degree", label: "Degree", type: "text", required: true, maxLength: 200, placeholder: "e.g. B.Tech in Computer Science" },
      { name: "subject", label: "Subject", type: "text", maxLength: 150, placeholder: "e.g. Computer Science and Engineering" },
      { name: "location", label: "Location", type: "text", maxLength: 150, placeholder: "e.g. Kolkata, India" },
      { name: "startDate", label: "Start date", type: "date", required: true, placeholder: "dd/mm/yyyy" },
      { name: "endDate", label: "End date", type: "date", placeholder: "dd/mm/yyyy", help: "Leave empty if ongoing" },
      { name: "current", label: "Ongoing", type: "checkbox", checkboxLabel: "Currently studying here" },
      { name: "grade", label: "Grade / CGPA", type: "text", maxLength: 80, placeholder: "e.g. CGPA 8.5 or 85%" },
      { name: "description", label: "Description", type: "textarea", rows: 4, maxLength: 2000, placeholder: "Describe your course, focus areas or achievements" },
      { name: "tags", label: "Coursework / subjects", type: "tags", placeholder: "Type a subject and press Enter, e.g. Data Structures" },
      { name: "image", label: "Cover image", type: "media", mediaKind: "image", purpose: "education" },
      { name: "result", label: "Result / marksheet (PDF)", type: "media", mediaKind: "document", purpose: "education" },
      orderField,
      statusField,
    ],
  },
};

const PAGE_OPTIONS = [
  { value: "/about", label: "About" },
  { value: "/education", label: "Education" },
  { value: "/experience", label: "Experience" },
  { value: "/skills", label: "Skills" },
  { value: "/projects", label: "Projects" },
  { value: "/certificates", label: "Certificates" },
  { value: "/contact", label: "Contact" },
];

export const SINGLETONS = {
  navbar: {
    title: "Navbar",
    subtitle: "Logo, brand name and which pages are visible",
    endpoint: "/settings",
    icon: PanelTop,
    fields: [
      { type: "section", label: "Brand" },
      { name: "navbar.brandName", label: "Brand name", type: "text", maxLength: 40, placeholder: "e.g. Niladri", help: "Shown next to the logo in the navbar" },
      { name: "navbar.logo", label: "Logo", type: "media", mediaKind: "image", purpose: "settings", help: "Also becomes the browser tab icon (favicon). A square PNG works best" },
      { type: "section", label: "Hide pages" },
      {
        name: "navbar.hiddenPages",
        label: "Tick the pages you do not need",
        type: "checkboxGroup",
        options: PAGE_OPTIONS,
        help: "Ticked pages disappear from the navbar, footer and search, and their URLs show a 404 page. Home cannot be hidden.",
      },
    ],
  },

  home: {
    title: "Home",
    subtitle: "Hero section shown on the home page",
    endpoint: "/profile",
    icon: Home,
    fields: [
      { name: "name", label: "Name", type: "text", required: true, maxLength: 100, placeholder: "e.g. Niladri Chatterjee" },
      { name: "title", label: "Professional title", type: "text", required: true, maxLength: 150, placeholder: "e.g. Full Stack Developer" },
      { name: "heroHeadline", label: "Headline", type: "text", maxLength: 150, placeholder: "e.g. I design & code for web", help: "Keep it short, about 4 to 7 words" },
      { name: "shortIntro", label: "Short introduction", type: "textarea", rows: 3, maxLength: 500, placeholder: "One or two sentences about what you do, e.g. Software Developer specialising in the MERN stack." },
      { name: "resume", label: "Resume / CV (PDF)", type: "media", mediaKind: "document", purpose: "profile", help: "Also used by the Download CV button on the About page" },
      { name: "social.linkedInFollowers", label: "LinkedIn followers count", type: "text", maxLength: 20, placeholder: "e.g. 4000+", help: "Shown on the Home page" },
    ],
  },

  about: {
    title: "About",
    subtitle: "Content of the About page",
    endpoint: "/profile",
    icon: User,
    fields: [
      { name: "profileImage", label: "Profile image", type: "media", mediaKind: "image", purpose: "profile" },
      { name: "aboutParagraphs", label: "About paragraphs", type: "list", multiline: true, placeholder: "Write a paragraph about yourself", help: "Each box is one paragraph on the About page" },
      { name: "quickFacts", label: "Quick facts", type: "list", placeholder: "e.g. B.Tech in Computer Science" },
      { name: "interests", label: "Areas of interest", type: "tags", placeholder: "Type an interest and press Enter, e.g. Machine Learning" },
      {
        name: "achievements",
        label: "Achievements",
        type: "objectList",
        addLabel: "Add achievement",
        fields: [
          {
            name: "icon",
            label: "Icon",
            type: "select",
            required: true,
            default: "code",
            options: ACHIEVEMENT_OPTIONS,
          },
          { name: "title", label: "Title", type: "text", required: true, maxLength: 100, placeholder: "e.g. 10+ projects completed" },
          { name: "description", label: "Description", type: "text", maxLength: 200, full: true, placeholder: "e.g. Built full stack web applications with the MERN stack" },
        ],
      },
    ],
  },

  contact: {
    title: "Contact",
    subtitle: "Contact details, social links and footer text",
    endpoint: "/profile",
    icon: Phone,
    fields: [
      { type: "section", label: "Contact details" },
      { name: "email", label: "Email", type: "email", placeholder: "you@example.com" },
      { name: "phone", label: "Phone", type: "text", maxLength: 30, placeholder: "e.g. +91 98765 43210" },
      { name: "whatsapp", label: "WhatsApp number", type: "text", maxLength: 30, placeholder: "e.g. 919876543210", help: "Digits with country code. Leave empty to use your phone number" },
      { name: "location", label: "Location", type: "text", maxLength: 150, placeholder: "e.g. Kolkata, India" },
      { name: "timezone", label: "Timezone", type: "timezone" },
      { type: "section", label: "Office hours" },
      { name: "officeHours.weekday", label: "Weekday hours", type: "text", maxLength: 100, placeholder: "e.g. 9:00 AM - 6:00 PM" },
      { name: "officeHours.saturday", label: "Saturday hours", type: "text", maxLength: 100, placeholder: "e.g. 10:00 AM - 2:00 PM" },
      { name: "officeHours.sunday", label: "Sunday hours", type: "text", maxLength: 100, placeholder: "e.g. Closed" },
      { type: "section", label: "Social links" },
      { name: "social.github", label: "GitHub profile", type: "url", placeholder: "https://github.com/your-username", help: "Your GitHub username is read from this link" },
      { name: "social.linkedin", label: "LinkedIn profile", type: "url", placeholder: "https://www.linkedin.com/in/your-name" },
      { name: "social.facebook", label: "Facebook page", type: "url", placeholder: "https://www.facebook.com/your-name" },
      { name: "social.instagram", label: "Instagram profile", type: "url", placeholder: "https://www.instagram.com/your-name" },
      { name: "social.youtube", label: "YouTube channel", type: "url", placeholder: "https://www.youtube.com/@your-channel" },
      { name: "social.twitterHandle", label: "X / Twitter handle", type: "text", maxLength: 16, placeholder: "@your_handle" },
      {
        name: "social.others",
        label: "Other links",
        type: "objectList",
        addLabel: "Add link",
        fields: [
          { name: "label", label: "Label", type: "text", required: true, maxLength: 40, placeholder: "e.g. Portfolio, Medium, Dribbble" },
          { name: "url", label: "URL", type: "url", required: true, placeholder: "https://example.com/your-profile" },
        ],
      },
      { type: "section", label: "Footer" },
      { name: "footerBlurb", label: "Footer description", type: "text", maxLength: 300, placeholder: "e.g. Software Developer based in Kolkata, India." },
    ],
  },

  settings: {
    title: "Settings",
    subtitle: "Site-wide SEO and social sharing",
    endpoint: "/settings",
    icon: Settings,
    fields: [
      { type: "section", label: "Site" },
      { name: "siteName", label: "Site name", type: "text", maxLength: 100, placeholder: "e.g. Niladri Chatterjee Portfolio" },
      { name: "baseUrl", label: "Base URL", type: "url", placeholder: "https://your-domain.com", help: "Used for canonical and social sharing links" },
      { name: "twitterHandle", label: "Twitter handle", type: "text", maxLength: 40, placeholder: "@your_handle" },
      { name: "defaultOgImage", label: "Default social sharing image", type: "media", mediaKind: "image", purpose: "settings" },
      { type: "section", label: "Per-page SEO" },
      {
        name: "pages",
        label: "Pages",
        type: "objectList",
        addLabel: "Add page",
        fields: [
          { name: "path", label: "Page path", type: "text", required: true, placeholder: "/about", maxLength: 100, help: "Must start with /, e.g. /projects" },
          { name: "title", label: "Page title", type: "text", maxLength: 120, placeholder: "Title shown in search results and the browser tab" },
          { name: "description", label: "Meta description", type: "textarea", rows: 2, maxLength: 320, placeholder: "One sentence summary shown in search results" },
          { name: "ogTitle", label: "Social sharing title", type: "text", maxLength: 120, placeholder: "Title shown when the page is shared on social media" },
          { name: "ogDescription", label: "Social sharing description", type: "textarea", rows: 2, maxLength: 320, placeholder: "Short text shown when the page is shared" },
          { name: "ogImage", label: "Social sharing image", type: "media", mediaKind: "image", purpose: "settings" },
          { name: "canonicalUrl", label: "Canonical URL", type: "url", placeholder: "https://your-domain.com/about" },
          { name: "noindex", label: "Search indexing", type: "checkbox", checkboxLabel: "Hide from search engines (noindex)" },
        ],
      },
    ],
  },
};
