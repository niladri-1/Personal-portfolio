import DataState from "@/components/DataState";
import { ACHIEVEMENT_ICONS } from "@/components/icons";
import { ScrollAnimation } from "@/components/ScrollAnimation";
import { useProfile } from "@/hooks/useContent";
import { fileUrl, optimizeImage } from "@/utils/format";
import { motion } from "framer-motion";
import { Code2, Globe } from "lucide-react";
import { Link } from "react-router-dom";

const About = () => {
  const { data: profile, isLoading, error, retry } = useProfile();

  const achievements = profile?.achievements || [];
  const interests = profile?.interests || [];
  const quickFacts = profile?.quickFacts || [];
  const paragraphs = profile?.aboutParagraphs || [];
  const imageUrl = profile?.profileImage?.secureUrl;
  const resumeUrl = fileUrl(profile?.resume);

  return (
    <div className="min-h-screen pt-20 px-4 max-w-4xl mx-auto pb-20">
      <ScrollAnimation>
        <motion.h2 className="text-4xl font-bold mb-8 gradient-text">
          About Me
        </motion.h2>
      </ScrollAnimation>

      <DataState isLoading={isLoading} error={error} onRetry={retry}>
        <div className="grid md:grid-cols-2 gap-8">
          {imageUrl && (
            <ScrollAnimation>
              <div className="aspect-square overflow-hidden rounded-2xl">
                <img
                  src={optimizeImage(imageUrl, 1200)}
                  alt={profile?.name || "Profile"}
                  width={600}
                  height={600}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
            </ScrollAnimation>
          )}

          <ScrollAnimation className="space-y-6">
            <div className="space-y-4">
              {paragraphs.map((text, i) => (
                <p key={i} className="text-gray-300 leading-relaxed">
                  {text}
                </p>
              ))}
            </div>

            {quickFacts.length > 0 && (
              <div className="pt-4">
                <h3 className="text-2xl font-semibold mb-4 gradient-text">
                  Quick Facts
                </h3>
                <ul className="list-none space-y-3">
                  {quickFacts.map((fact) => (
                    <motion.li
                      key={fact}
                      className="flex items-center space-x-2 text-gray-300"
                    >
                      <span className="w-2 h-2 bg-white rounded-full" />
                      <span>{fact}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex justify-start space-x-4">
              {resumeUrl && (
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3 bg-white text-black rounded-full font-medium hover:bg-gray-100 transition-colors"
                >
                  Download CV
                </a>
              )}
              <Link
                to="/skills"
                className="px-6 py-3 bg-white/10 text-white rounded-full font-medium hover:bg-white/20 transition-colors"
              >
                My Skills
              </Link>
            </div>
          </ScrollAnimation>
        </div>

        {achievements.length > 0 && (
          <ScrollAnimation>
            <div className="mt-16">
              <h3 className="text-2xl font-semibold mb-8 gradient-text">
                Achievements
              </h3>
              <div className="grid md:grid-cols-3 gap-6">
                {achievements.map((achievement) => {
                  const Icon = ACHIEVEMENT_ICONS[achievement.icon] || Code2;
                  return (
                    <div
                      key={achievement.title}
                      className="bg-white/5 p-6 rounded-xl backdrop-blur-sm"
                    >
                      <div className="text-white mb-4">
                        <Icon className="w-6 h-6" />
                      </div>
                      <h4 className="text-xl font-semibold mb-2">
                        {achievement.title}
                      </h4>
                      <p className="text-gray-400">{achievement.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </ScrollAnimation>
        )}

        {interests.length > 0 && (
          <ScrollAnimation>
            <div className="mt-16">
              <h3 className="text-2xl font-semibold mb-8 gradient-text">
                Areas of Interest
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {interests.map((interest) => (
                  <div
                    key={interest}
                    className="bg-white/5 p-4 rounded-xl backdrop-blur-sm flex items-center gap-3"
                  >
                    <Globe className="w-5 h-5 text-gray-400" />
                    <span className="text-gray-300">{interest}</span>
                  </div>
                ))}
              </div>
            </div>
          </ScrollAnimation>
        )}
      </DataState>
    </div>
  );
};

export default About;
