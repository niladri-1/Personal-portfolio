import DataState from "@/components/DataState";
import { ScrollAnimation } from "@/components/ScrollAnimation";
import { CategoryIcon, SkillIcon } from "@/components/SkillIcon";
import { useSkills } from "@/hooks/useContent";

const Skills = () => {
  const { data, isLoading, error, retry } = useSkills();
  const skills = data || [];

  return (
    <div className="min-h-screen pt-20 px-4 max-w-6xl mx-auto pb-20">
      <ScrollAnimation>
        <h2 className="text-4xl font-bold mb-4 gradient-text">
          Technical Skills
        </h2>
      </ScrollAnimation>

      <ScrollAnimation>
        <p className="text-gray-400 mb-12 max-w-2xl">
          A comprehensive overview of my technical expertise and tools I work
          with
        </p>
      </ScrollAnimation>

      <DataState
        isLoading={isLoading}
        error={error}
        onRetry={retry}
        isEmpty={skills.length === 0}
        emptyMessage="No skills added yet."
      >
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {skills.map((skillGroup) => (
            <ScrollAnimation key={skillGroup._id}>
              <div className="bg-gray-800/50 p-6 rounded-lg backdrop-blur-sm hover:bg-gray-800/70 transition-all border border-white/5">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="p-2 bg-white/10 rounded-lg">
                    <CategoryIcon iconKey={skillGroup.iconKey} />
                  </div>
                  <h3 className="text-lg font-semibold">{skillGroup.name}</h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {skillGroup.items.map((skill) => (
                    <div
                      key={skill._id}
                      className="bg-gray-700/50 px-4 py-3 rounded-lg flex items-center justify-center gap-2 hover:bg-white/10 transition-all group"
                    >
                      <div className="text-gray-400 group-hover:text-white transition-colors">
                        <SkillIcon
                          iconKey={skill.iconKey}
                          customIcon={skill.customIcon}
                        />
                      </div>
                      <span className="text-gray-400 group-hover:text-white transition-colors text-sm">
                        {skill.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </ScrollAnimation>
          ))}
        </div>
      </DataState>
    </div>
  );
};

export default Skills;
