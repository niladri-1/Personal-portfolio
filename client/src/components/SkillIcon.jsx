import { optimizeImage } from "@/utils/format";
import {
  Brain,
  Cloud,
  Code2,
  Database,
  GitBranch,
  Layout,
  MessageSquare,
  Server,
  Terminal,
  Users,
  Wrench,
} from "lucide-react";
import {
  AWSLogo,
  BashLogo,
  BcryptLogo,
  ExpressLogo,
  GitLogo,
  JavaScriptLogo,
  JWTLogo,
  LinuxLogo,
  MongoDBLogo,
  NextjsLogo,
  NodeLogo,
  PostmanLogo,
  PythonLogo,
  ReactLogo,
  ReduxLogo,
  RenderLogo,
  TailwindLogo,
  TypeScriptLogo,
  UbuntuLogo,
  VercelLogo,
  VSCodeLogo,
  WindowsLogo,
} from "./TechLogos";

const SKILL_ICONS = {
  javascript: <JavaScriptLogo />,
  typescript: <TypeScriptLogo />,
  python: <PythonLogo />,
  bash: <BashLogo />,
  react: <ReactLogo />,
  nextjs: <NextjsLogo />,
  tailwind: <TailwindLogo />,
  redux: <ReduxLogo />,
  nodejs: <NodeLogo />,
  express: <ExpressLogo />,
  jwt: <JWTLogo />,
  bcrypt: <BcryptLogo />,
  mongodb: <MongoDBLogo />,
  aws: <AWSLogo />,
  git: <GitLogo />,
  vercel: <VercelLogo />,
  render: <RenderLogo />,
  vscode: <VSCodeLogo />,
  postman: <PostmanLogo />,
  windows: <WindowsLogo />,
  ubuntu: <UbuntuLogo />,
  linux: <LinuxLogo />,
  cloud: <Cloud className="w-4 h-4" />,
  users: <Users className="w-4 h-4" />,
  message: <MessageSquare className="w-4 h-4" />,
  wrench: <Wrench className="w-4 h-4" />,
};

const CATEGORY_ICONS = {
  code: Code2,
  layout: Layout,
  server: Server,
  database: Database,
  cloud: Cloud,
  terminal: Terminal,
  wrench: Wrench,
  users: Users,
  brain: Brain,
  message: MessageSquare,
  "git-branch": GitBranch,
};

export const SKILL_ICON_KEYS = Object.keys(SKILL_ICONS);
export const CATEGORY_ICON_KEYS = Object.keys(CATEGORY_ICONS);

export const SkillIcon = ({ iconKey, customIcon }) => {
  if (customIcon?.secureUrl) {
    return (
      <img
        src={optimizeImage(customIcon.secureUrl, 64)}
        alt=""
        className="w-4 h-4 object-contain"
      />
    );
  }
  return SKILL_ICONS[iconKey] || <Wrench className="w-4 h-4" />;
};

export const CategoryIcon = ({ iconKey }) => {
  const Icon = CATEGORY_ICONS[iconKey] || Code2;
  return <Icon className="w-6 h-6" />;
};

const SKILL_LABELS = {
  javascript: "JavaScript", typescript: "TypeScript", python: "Python", bash: "Bash",
  react: "React", nextjs: "Next.js", tailwind: "Tailwind CSS", redux: "Redux",
  nodejs: "Node.js", express: "Express", jwt: "JWT", bcrypt: "Bcrypt", mongodb: "MongoDB",
  aws: "AWS", git: "Git", vercel: "Vercel", render: "Render", vscode: "VS Code",
  postman: "Postman", windows: "Windows", ubuntu: "Ubuntu", linux: "Linux",
  cloud: "Cloud", users: "People", message: "Message", wrench: "Tools",
};

const CATEGORY_LABELS = {
  code: "Code", layout: "Layout", server: "Server", database: "Database", cloud: "Cloud",
  terminal: "Terminal", wrench: "Tools", users: "People", brain: "Brain",
  message: "Message", "git-branch": "Git branch",
};

const iconBox = (node) => (
  <span className="w-6 h-6 flex items-center justify-center text-gray-300">{node}</span>
);

export const SKILL_ICON_OPTIONS = SKILL_ICON_KEYS.map((value) => ({
  value,
  label: SKILL_LABELS[value] || value,
  icon: iconBox(SKILL_ICONS[value]),
}));

export const CATEGORY_ICON_OPTIONS = CATEGORY_ICON_KEYS.map((value) => {
  const Icon = CATEGORY_ICONS[value];
  return { value, label: CATEGORY_LABELS[value] || value, icon: iconBox(<Icon className="w-5 h-5" />) };
});
