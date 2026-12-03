import DataState from "@/components/DataState";
import { ScrollAnimation } from "@/components/ScrollAnimation";
import { useProjects } from "@/hooks/useContent";
import { optimizeImage } from "@/utils/format";
import { ExternalLink, Github } from "lucide-react";

const Projects = () => {
  const { data, isLoading, error, retry } = useProjects();
  const projects = data || [];

  return (
    <div className="min-h-screen pt-20 px-4 max-w-6xl mx-auto pb-20">
      <ScrollAnimation>
        <h2 className="text-4xl font-bold mb-12 gradient-text">
          Featured Projects
        </h2>
      </ScrollAnimation>

      <DataState
        isLoading={isLoading}
        error={error}
        onRetry={retry}
        isEmpty={projects.length === 0}
        emptyMessage="No projects published yet."
      >
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {projects.map((project) => (
            <ScrollAnimation key={project._id}>
              <div className="bg-gray-800/50 rounded-lg overflow-hidden backdrop-blur-sm h-full flex flex-col">
                {project.thumbnail?.secureUrl && (
                  <img
                    src={optimizeImage(project.thumbnail.secureUrl, 800)}
                    alt={project.title}
                    loading="lazy"
                    width={600}
                    height={300}
                    className="w-full h-48 object-cover"
                  />
                )}
                <div className="p-6 flex flex-col flex-grow">
                  <h3 className="text-xl font-semibold mb-2">
                    {project.title}
                  </h3>
                  <p className="text-gray-400 mb-4 flex-grow">
                    {project.shortDescription}
                  </p>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {project.technologies.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-1 text-sm bg-purple-500/20 rounded"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="flex space-x-4">
                    {project.githubUrl && (
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center space-x-1 text-gray-300 hover:text-white transition-colors"
                      >
                        <Github className="w-4 h-4" />
                        <span>Code</span>
                      </a>
                    )}
                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center space-x-1 text-gray-300 hover:text-white transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Live</span>
                      </a>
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

export default Projects;
