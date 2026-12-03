import DataState from "@/components/DataState";
import { ScrollAnimation } from "@/components/ScrollAnimation";
import { useCertificates } from "@/hooks/useContent";
import { fileUrl, formatCertDate } from "@/utils/format";
import { motion } from "framer-motion";
import { Award, Calendar, ExternalLink } from "lucide-react";

const Certificates = () => {
  const { data, isLoading, error, retry } = useCertificates();
  const certificates = data || [];

  return (
    <div className="min-h-screen pt-20 px-4 max-w-6xl mx-auto pb-20">
      <ScrollAnimation>
        <motion.div
          className="flex items-center gap-3 mb-12"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
        >
          <Award className="w-8 h-8" />
          <h2 className="text-4xl font-bold gradient-text">Certificates</h2>
        </motion.div>
      </ScrollAnimation>

      <DataState
        isLoading={isLoading}
        error={error}
        onRetry={retry}
        isEmpty={certificates.length === 0}
        emptyMessage="No certificates published yet."
      >
        <div className="grid md:grid-cols-2 gap-6">
          {certificates.map((cert) => {
            const link = fileUrl(cert.file) || cert.credentialUrl;
            return (
              <ScrollAnimation key={cert._id}>
                <div className="bg-gray-800/50 p-6 rounded-lg backdrop-blur-sm hover:bg-gray-800/70 transition-all group border border-white/5 h-full flex flex-col">
                  <h3 className="text-xl font-semibold mb-2">{cert.title}</h3>
                  <div className="text-gray-400 space-y-2 flex flex-col flex-grow">
                    <div className="flex items-center justify-between">
                      <span className="text-lg">{cert.issuer}</span>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <span>{formatCertDate(cert.issueDate)}</span>
                      </div>
                    </div>
                    <p className="text-gray-300 line-clamp-2">
                      {cert.description}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-4">
                      {cert.skills.map((skill) => (
                        <span
                          key={skill}
                          className="px-2 py-1 text-sm bg-white/10 rounded-full"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                    {link && (
                      <div className="mt-auto pt-4">
                        <a
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 text-blue-400 hover:text-blue-300 group-hover:translate-x-2 transition-transform"
                        >
                          View Certificate
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </ScrollAnimation>
            );
          })}
        </div>
      </DataState>
    </div>
  );
};

export default Certificates;
