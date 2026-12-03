import DataState from "@/components/DataState";
import { ScrollAnimation } from "@/components/ScrollAnimation";
import { useEducation } from "@/hooks/useContent";
import { fileUrl, formatPeriod, optimizeImage } from "@/utils/format";
import { motion } from "framer-motion";
import {
  Award,
  BookOpen,
  Calendar,
  ExternalLink,
  FileText,
  GraduationCap,
  MapPin,
} from "lucide-react";

const Education = () => {
  const { data, isLoading, error, retry } = useEducation();
  const educationData = data || [];

  return (
    <div className="min-h-screen pt-20 px-4 max-w-6xl mx-auto pb-20">
      <ScrollAnimation>
        <motion.div
          className="flex items-center gap-3 mb-12"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
        >
          <GraduationCap className="w-8 h-8" />
          <h2 className="text-4xl font-bold gradient-text">Education</h2>
        </motion.div>
      </ScrollAnimation>

      <DataState
        isLoading={isLoading}
        error={error}
        onRetry={retry}
        isEmpty={educationData.length === 0}
        emptyMessage="No education entries yet."
      >
        <div className="space-y-12">
          {educationData.map((edu) => (
            <ScrollAnimation key={edu._id}>
              <div className="relative bg-gray-800/50 rounded-xl overflow-hidden backdrop-blur-sm hover:bg-gray-800/70 transition-all">
                <div className="absolute top-0 right-0 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-bl-xl flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-300" />
                  <span className="text-gray-300">
                    {formatPeriod(edu.startDate, edu.endDate, {
                      current: edu.current,
                      long: true,
                    })}
                  </span>
                </div>

                <div className="grid md:grid-cols-[350px,1fr]">
                  <div className="relative h-96 md:h-full">
                    {edu.image?.secureUrl && (
                      <img
                        src={optimizeImage(edu.image.secureUrl, 800)}
                        alt={edu.institution}
                        loading="lazy"
                        width={350}
                        height={400}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex items-end">
                      <div className="p-6">
                        <h3 className="text-xl font-bold mb-2">
                          {edu.institution}
                        </h3>
                        {edu.location && (
                          <div className="flex items-center gap-2 text-gray-300 mb-1">
                            <MapPin className="w-4 h-4" />
                            <span>{edu.location}</span>
                          </div>
                        )}
                        {edu.grade && (
                          <div className="flex items-center gap-2 text-gray-300">
                            <Award className="w-4 h-4" />
                            <span>{edu.grade}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <BookOpen className="w-5 h-5 text-gray-400" />
                      <h4 className="text-lg font-semibold">{edu.degree}</h4>
                    </div>

                    {edu.description && (
                      <div className="flex items-start gap-2 text-gray-300 mb-6">
                        <FileText className="w-5 h-5 mt-1 flex-shrink-0" />
                        <p className="text-sm leading-relaxed">
                          {edu.description}
                        </p>
                      </div>
                    )}

                    {edu.tags?.length > 0 && (
                      <div className="mb-6">
                        <div className="flex flex-wrap gap-2">
                          {edu.tags.map((tag) => (
                            <span
                              key={tag}
                              className="px-3 py-1 bg-white/10 rounded-full text-sm"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {edu.result && (
                      <motion.a
                        href={fileUrl(edu.result)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-6 py-2.5 bg-white/10 hover:bg-white/20 rounded-lg transition-all text-sm font-medium"
                        whileHover={{ scale: 1.02 }}
                      >
                        View Result
                        <ExternalLink className="w-4 h-4" />
                      </motion.a>
                    )}
                  </div>
                </div>
              </div>
            </ScrollAnimation>
          ))}
        </div>
      </DataState>
    </div>
  );
};

export default Education;
